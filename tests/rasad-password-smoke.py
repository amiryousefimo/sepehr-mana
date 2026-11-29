"""Test password management on a disposable local standalone build."""

import argparse
from contextlib import contextmanager
from datetime import datetime
from hashlib import sha256
from http.cookiejar import CookieJar
import json
import os
from pathlib import Path
import runpy
from secrets import token_hex, token_urlsafe
import socket
import subprocess
from tempfile import TemporaryDirectory
from time import monotonic, sleep
from urllib.error import URLError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import HTTPCookieProcessor, ProxyHandler, build_opener


auth_smoke = runpy.run_path(str(Path(__file__).with_name("rasad-auth-smoke.py")))
change_path = "/dashboard_2/access-log/accounts"
log_path = "/dashboard_2/access-log"
dashboard_path = "/dashboard_2"
report_path = "/dashboard_2/report"
audit_ip_header = "x-test-rasad-client-ip"
audit_ip = "192.0.2.42"


class Browser(auth_smoke["Browser"]):
    def __init__(self, origin):
        self.origin = origin
        self.jar = CookieJar()
        self.opener = build_opener(ProxyHandler({}), auth_smoke["NoRedirect"](), HTTPCookieProcessor(self.jar))
        self.opener.addheaders.append((audit_ip_header, audit_ip))


def local_port():
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


@contextmanager
def standalone(server, environment, private_path):
    origin = f"http://127.0.0.1:{environment['PORT']}"
    with (private_path / "server.log").open("ab") as log:
        instance = subprocess.Popen(["node", str(server)], cwd=server.parent, env=environment,
                                    stdout=log, stderr=subprocess.STDOUT)
        try:
            deadline = monotonic() + 35
            browser = Browser(origin)
            while monotonic() < deadline and instance.poll() is None:
                try:
                    browser.request(dashboard_path, 200)
                except URLError:
                    sleep(0.2)
                else:
                    break
            else:
                raise AssertionError("The isolated local standalone build did not start")
            yield origin
        finally:
            if instance.poll() is None:
                instance.terminate()
                try:
                    instance.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    instance.kill()
                    instance.wait(timeout=10)


def viewer_login(browser, username, password, *, status=None):
    _, headers = browser.request(dashboard_path + "/session", 303, form={"username": username, "password": password})
    query = parse_qs(urlsplit(headers["Location"]).query)
    assert query.get("status") == (None if status is None else [status]), "Unexpected dashboard login result"
    return headers


def change_form(username, current, replacement, confirmation=None):
    return {"username": username, "currentPassword": current, "newPassword": replacement,
            "confirmPassword": replacement if confirmation is None else confirmation}


def rotate(browser, form, status, destination=log_path):
    _, headers = browser.request(change_path, 303, form=form)
    target = urlsplit(headers["Location"])
    assert target.path == destination, "Unexpected password change redirect"
    assert parse_qs(target.query).get("accountStatus") == [status], "Unexpected password change status"
    assert "no-store" in headers.get("Cache-Control", ""), "Password change redirects must be private"
    return headers


def verify_change_audit(browser, headers, target_account, private_path, sensitive_values, *,
                        result="password_changed", reason="password_rotated"):
    event_id = auth_smoke["event_ref"](headers)
    page, page_headers = browser.request(log_path + "?" + urlencode({"ref": event_id, "result": result}), 200)
    assert b'data-outcome="' + result.encode() + b'"' in page and event_id.encode() in page and b"<time " in page
    assert "no-store" in page_headers.get("Cache-Control", "")
    audit_data = b"\n".join(path.read_bytes() for path in (private_path / "audit").glob("rasad-*.jsonl"))
    events = [json.loads(line) for line in audit_data.splitlines() if line.strip()]
    found = [event for event in events if event["id"] == event_id]
    assert len(found) == 1, "Password change needs one correlatable audit event"
    event = found[0]
    assert (event["source"], event["result"], event["reason"], event["account"]) == (
        "rasad-accounts", result, reason, target_account
    )
    assert event["ip"] == audit_ip and event["ipSource"] == "trusted_header" and audit_ip.encode() in page
    assert datetime.fromisoformat(event["time"].replace("Z", "+00:00")).utcoffset() is not None
    for value in sensitive_values:
        assert value.encode() not in page and value.encode() not in audit_data, "Credential was exposed in audit"


def main(server):
    username = "smoke-" + token_hex(5)
    other_username = "smoke-" + token_hex(5)
    initial_viewer, other_password, initial_admin, new_admin, invalid, signing_secret = [token_urlsafe(32) for _ in range(6)]
    new_viewer = token_urlsafe(18) + " " + token_urlsafe(18)
    viewer_accounts = {}
    for name, password in ((username, initial_viewer), (other_username, other_password)):
        salt = token_hex(16)
        viewer_accounts[name] = salt + ":" + sha256(f"{salt}:{password}".encode()).hexdigest()
    secrets_to_check = (initial_viewer, other_password, initial_admin, new_viewer, new_admin, invalid, signing_secret)

    with TemporaryDirectory(prefix="rasad-password-test-") as folder:
        private_path = Path(folder).resolve()
        account_store = private_path / "accounts.json"
        environment = {key: value for key, value in os.environ.items()
                       if not key.upper().startswith(("RASAD_", "ADMIN_"))}
        environment.update(
            HOSTNAME="127.0.0.1", PORT=str(local_port()), NODE_ENV="production", NEXT_TELEMETRY_DISABLED="1",
            ADMIN_PASSWORD=initial_admin, ADMIN_SECRET=signing_secret,
            RASAD_VIEWER_ACCOUNTS=json.dumps(viewer_accounts),
            RASAD_ACCOUNT_STORE_PATH=str(account_store), RASAD_AUDIT_DIR=str(private_path / "audit"),
            RASAD_AUDIT_IP_HEADER=audit_ip_header,
        )

        with standalone(server, environment, private_path) as origin:
            visitor, admin, other_admin, viewer, other_viewer, site_admin = (Browser(origin) for _ in range(6))
            proposed = change_form(username, initial_admin, new_viewer)
            visitor.request(log_path, 404)
            visitor.request(change_path, 403, form=proposed)
            viewer_login(viewer, username, initial_viewer)
            viewer.request(report_path, 200)
            viewer_login(other_viewer, other_username, other_password)
            viewer.request(log_path, 404)
            viewer.request(change_path, 403, form=proposed)
            for browser in (admin, other_admin):
                viewer_login(browser, "admin", initial_admin)
                admin_page, headers = browser.request(log_path, 200)
                assert change_path.encode() in admin_page and username.encode() in admin_page
                assert "no-store" in headers.get("Cache-Control", "")
                assert "frame-ancestors 'none'" in headers.get("Content-Security-Policy", "")
            site_admin.request("/api/admin/auth", 200, payload={"password": initial_admin})
            site_admin.request(log_path, 200)
            _, wrong_origin = admin.request(change_path, 403, form=proposed, origin="https://unrelated.invalid")
            verify_change_audit(admin, wrong_origin, None, private_path, secrets_to_check, result="blocked", reason="invalid_origin")
            wrong_password = rotate(admin, change_form(username, initial_viewer, new_viewer), "invalid-current")
            verify_change_audit(admin, wrong_password, "admin", private_path, secrets_to_check, result="rejected", reason="wrong_password")
            rotate(admin, change_form(username, initial_admin, new_viewer, invalid), "password-mismatch")
            rotate(admin, change_form(username, initial_admin, "short"), "password-policy")
            rotate(admin, {**proposed, "unexpected": "field"}, "invalid-request")
            rotate(admin, change_form("missing-" + token_hex(5), initial_admin, new_viewer), "unknown-account")
            viewer.request(report_path, 200)

            viewer_change = rotate(admin, proposed, "updated")
            viewer.request(report_path, 401)
            other_viewer.request(report_path, 200)
            viewer_login(viewer, username, initial_viewer, status="invalid")
            viewer_login(viewer, username, new_viewer)
            viewer.request(report_path, 200)
            verify_change_audit(admin, viewer_change, username, private_path, secrets_to_check)

            admin_change = rotate(admin, change_form("admin", initial_admin, new_admin), "updated", dashboard_path)
            admin.request(log_path, 404)
            other_admin.request(log_path, 404)
            site_admin.request(log_path, 404)
            viewer.request(report_path, 200)
            viewer_login(admin, "admin", initial_admin, status="invalid")
            viewer_login(admin, "admin", new_admin)
            verify_change_audit(admin, admin_change, "admin", private_path, secrets_to_check)
            site_admin.request("/api/admin/auth", 401, payload={"password": new_admin})
            site_admin.request("/api/admin/auth", 200, payload={"password": initial_admin})
            site_admin.request(log_path, 404)

        assert account_store.is_file(), "Rotated passwords require durable storage"
        stored = account_store.read_bytes()
        for value in secrets_to_check:
            assert value.encode() not in stored, "Plaintext credential was written to the account store"

        environment["PORT"] = str(local_port())
        with standalone(server, environment, private_path) as origin:
            admin, viewer = Browser(origin), Browser(origin)
            viewer_login(admin, "admin", initial_admin, status="invalid")
            viewer_login(admin, "admin", new_admin)
            viewer_login(viewer, username, initial_viewer, status="invalid")
            viewer_login(viewer, username, new_viewer)
            viewer.request(report_path, 200)
            verify_change_audit(admin, viewer_change, username, private_path, secrets_to_check)
            verify_change_audit(admin, admin_change, "admin", private_path, secrets_to_check)

            account_store.write_text("invalid-json", encoding="utf-8")
            admin.request(log_path, 404)
            viewer.request(report_path, 401)
            visitor = Browser(origin)
            viewer_login(visitor, "admin", initial_admin, status="unavailable")
            viewer_login(visitor, username, initial_viewer, status="unavailable")
            assert visitor.cookie("rasad_admin") is None and visitor.cookie("rasad_session") is None

    print("Password authorization, scoped invalidation, private audit, durable storage and safe failure passed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", type=Path, default=Path(__file__).resolve().parents[1] / ".next/standalone/server.js")
    args = parser.parse_args()
    server = args.server.resolve()
    if not server.is_file():
        parser.error("Build the standalone app first with npm run build.")
    main(server)
