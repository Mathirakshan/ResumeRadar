"""File and input validation used by the /analyze endpoint."""
import os

ALLOWED_EXTENSIONS = {".pdf", ".docx"}
OPTIONAL_EXTENSIONS = {".doc"}  # accepted by filename only; rejected with a clear error (no safe parser)

ALLOWED_MIME_TYPES = {
    ".pdf": {"application/pdf"},
    ".docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/zip",  # some browsers/clients send this for .docx
    },
}

# Content-types that are plausible/generic fallbacks many HTTP clients and
# tools send when they don't bother sniffing — never a reason to reject on
# their own. Real validation is the magic-byte check in file_parser.py;
# this function only catches a MIME type that actively claims to be a
# different, suspicious category (image, executable, script, archive-as-
# something-else), per "never trust only the client MIME type" — meaning
# don't gate on it strictly either, just use it as one more weak signal.
GENERIC_FALLBACK_MIME_TYPES = {"application/octet-stream", "binary/octet-stream", ""}
SUSPICIOUS_MIME_PREFIXES = ("image/", "video/", "audio/", "text/x-", "application/x-msdownload",
                             "application/x-executable", "application/x-sh", "application/javascript")


def get_extension(filename: str) -> str:
    return os.path.splitext(filename or "")[1].lower()


def is_supported_extension(filename: str) -> bool:
    ext = get_extension(filename)
    return ext in ALLOWED_EXTENSIONS or ext in OPTIONAL_EXTENSIONS


def is_plausible_mime(filename: str, content_type: str | None) -> bool:
    """
    Never trust only the client-provided MIME type — this is a weak,
    permissive signal layered on top of extension + magic-byte sniffing
    (file_parser.py), not the sole gate. Only rejects when the header
    actively claims a suspicious, clearly-wrong category; a missing,
    generic, or exactly-matching type all pass here.
    """
    ext = get_extension(filename)
    if ext not in ALLOWED_MIME_TYPES:
        return True  # .doc or unknown — extension check already gates this
    if not content_type:
        return True
    ct = content_type.split(";")[0].strip().lower()
    if ct in GENERIC_FALLBACK_MIME_TYPES or ct in ALLOWED_MIME_TYPES[ext]:
        return True
    return not ct.startswith(SUSPICIOUS_MIME_PREFIXES)


def looks_like_pdf(data: bytes) -> bool:
    return data[:5] == b"%PDF-"


def looks_like_zip_based_office(data: bytes) -> bool:
    # .docx is a zip container; zip files start with "PK"
    return data[:2] == b"PK"
