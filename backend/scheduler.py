import logging
import smtplib
import ssl
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from sqlalchemy.orm import Session

from config import CHECK_INTERVAL_MINUTES, SITE_URL, SMTP_FROM_NAME, SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USER
from database import SessionLocal
from models import Letter

logger = logging.getLogger("scheduler")


def send_email(to_email: str, letter_id: str, read_token: str, title: str):
    if not SMTP_USER or not SMTP_PASSWORD:
        logger.warning("[SMTP] SMTP not configured, skipping email")
        return

    read_url = f"{SITE_URL}/?token={read_token}"

    subject = f"Ваше письмо готово к чтению: {title}"

    html = f"""\
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
</head>
<body style="margin:0;padding:0;background:#0C30CC;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.95);border-radius:20px;overflow:hidden;">
<tr><td style="padding:40px 40px 30px;text-align:center;">
<div style="font-size:40px;margin-bottom:16px;">&#9993;</div>
<h1 style="margin:0 0 8px;font-size:24px;color:#0C30CC;">Письмо доставлено!</h1>
<p style="margin:0;color:#666;font-size:14px;">Пришло время прочитать послание из прошлого</p>
</td></tr>
<tr><td style="padding:0 40px;">
<div style="background:#F5F7FF;border-radius:12px;padding:24px;border:1px solid #E0E7FF;">
<p style="margin:0 0 4px;color:#999;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Заголовок</p>
<p style="margin:0;color:#0C30CC;font-size:18px;font-weight:bold;">{title}</p>
</div>
</td></tr>
<tr><td style="padding:30px 40px 40px;text-align:center;">
<a href="{read_url}" style="display:inline-block;padding:16px 48px;background:#FFD166;color:#0C30CC;font-size:16px;font-weight:bold;text-decoration:none;border-radius:12px;">
Прочитать письмо
</a>
<p style="margin:20px 0 0;color:#999;font-size:12px;">Если кнопка не работает, скопируйте ссылку:<br><a href="{read_url}" style="color:#0C30CC;">{read_url}</a></p>
</td></tr>
<tr><td style="padding:20px 40px;border-top:1px solid #eee;">
<p style="margin:0;color:#bbb;font-size:11px;text-align:center;">
Это автоматическое уведомление от сервиса «Письмо в будущее»
</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>"""

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{SMTP_FROM_NAME} <{SMTP_USER}>"
    msg["To"] = to_email
    msg.attach(MIMEText(html, "html", "utf-8"))

    context = ssl.create_default_context()
    with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=context) as server:
        server.login(SMTP_USER, SMTP_PASSWORD)
        server.sendmail(SMTP_USER, to_email, msg.as_string())

    logger.info(f"[SMTP] Email sent to {to_email} for letter {letter_id}")


def check_and_deliver():
    now = datetime.now(timezone.utc)
    db: Session = SessionLocal()

    try:
        pending = (
            db.query(Letter)
            .filter(Letter.is_delivered == False, Letter.deliver_at <= now)
            .all()
        )

        if not pending:
            return

        logger.info(f"[Scheduler] Found {len(pending)} letters to deliver")

        for letter in pending:
            try:
                send_email(
                    to_email=letter.owner.email,
                    letter_id=letter.id,
                    read_token=letter.read_token,
                    title=letter.title,
                )
                letter.is_delivered = True
                db.commit()
                logger.info(f"[Scheduler] Delivered letter {letter.id} to {letter.owner.email}")
            except Exception as e:
                logger.error(f"[Scheduler] Failed to deliver letter {letter.id}: {e}")
                db.rollback()
    finally:
        db.close()


def start_scheduler():
    from apscheduler.schedulers.background import BackgroundScheduler

    scheduler = BackgroundScheduler()
    scheduler.add_job(
        check_and_deliver,
        "interval",
        minutes=CHECK_INTERVAL_MINUTES,
        id="deliver_letters",
    )
    scheduler.start()
    logger.info(f"[Scheduler] Started — checking every {CHECK_INTERVAL_MINUTES} min")
