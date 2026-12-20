"""
In-memory ATS-friendly DOCX resume generator using python-docx.
Produces a clean single-column Word document with standard headings so
every commercial ATS parses it accurately. Never writes files to disk.
"""
import io
import re

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

from app.models.requests import ResumeExportRequest


def safe_filename(full_name: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", (full_name or "Resume").strip()).strip("_")
    return f"{slug[:60] or 'Resume'}_Resume.docx"


def _add_bottom_border(paragraph, color_hex: str = "1E293B") -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), color_hex)
    p_bdr.append(bottom)
    p_pr.append(p_bdr)


def _add_section_heading(doc: Document, title: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(title.upper())
    run.bold = True
    run.font.name = "Calibri"
    run.font.size = Pt(10.5)
    run.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)
    _add_bottom_border(p, "CBD5E1")


def build_resume_docx(data: ResumeExportRequest) -> bytes:
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(0.55)
        section.bottom_margin = Inches(0.55)
        section.left_margin = Inches(0.6)
        section.right_margin = Inches(0.6)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10)
    normal.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)

    # Header: Name
    name_p = doc.add_paragraph()
    name_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    name_p.paragraph_format.space_before = Pt(0)
    name_p.paragraph_format.space_after = Pt(2)
    name_r = name_p.add_run(data.full_name.strip())
    name_r.bold = True
    name_r.font.size = Pt(20)
    name_r.font.color.rgb = RGBColor(0x0F, 0x17, 0x2A)

    # Role subtitle
    if data.role.strip():
        role_p = doc.add_paragraph()
        role_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        role_p.paragraph_format.space_after = Pt(3)
        role_r = role_p.add_run(data.role.strip())
        role_r.font.size = Pt(11)
        role_r.font.color.rgb = RGBColor(0x33, 0x41, 0x55)

    # Contact line
    contact_parts = [
        p.strip()
        for p in (data.email, data.phone, data.location, data.linkedin, data.github)
        if p and p.strip()
    ]
    if contact_parts:
        c_p = doc.add_paragraph()
        c_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        c_p.paragraph_format.space_after = Pt(6)
        c_r = c_p.add_run("  |  ".join(contact_parts))
        c_r.font.size = Pt(9)
        c_r.font.color.rgb = RGBColor(0x47, 0x55, 0x69)

    # Professional Summary
    if data.summary.strip():
        _add_section_heading(doc, "Professional Summary")
        p = doc.add_paragraph(data.summary.strip())
        p.paragraph_format.space_after = Pt(4)

    # Skills
    clean_skills = [s.strip() for s in data.skills if s and s.strip()]
    if clean_skills:
        _add_section_heading(doc, "Skills")
        p = doc.add_paragraph(", ".join(clean_skills))
        p.paragraph_format.space_after = Pt(4)

    # Experience
    exp_items = [e for e in data.experience if (e.title or e.company or e.desc or e.bullets)]
    if exp_items:
        _add_section_heading(doc, "Experience")
        for item in exp_items:
            header_p = doc.add_paragraph()
            header_p.paragraph_format.space_before = Pt(4)
            header_p.paragraph_format.space_after = Pt(1)
            header_p.paragraph_format.keep_with_next = True
            title_company = " — ".join(x for x in (item.title.strip(), item.company.strip()) if x)
            r_title = header_p.add_run(title_company)
            r_title.bold = True
            r_title.font.size = Pt(10.2)
            if item.dates.strip():
                r_dates = header_p.add_run(f"   ({item.dates.strip()})")
                r_dates.font.size = Pt(9.2)
                r_dates.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
            bullets = [b.strip() for b in item.bullets if b and b.strip()]
            if not bullets and item.desc.strip():
                bullets = [line.strip(" -•*") for line in item.desc.splitlines() if line.strip(" -•*")]
            for b in bullets:
                bp = doc.add_paragraph(b, style="List Bullet")
                bp.paragraph_format.space_after = Pt(1.5)
                bp.paragraph_format.left_indent = Inches(0.22)

    # Projects
    proj_items = [p for p in data.projects if (p.name or p.desc)]
    if proj_items:
        _add_section_heading(doc, "Projects")
        for proj in proj_items:
            hp = doc.add_paragraph()
            hp.paragraph_format.space_before = Pt(3)
            hp.paragraph_format.space_after = Pt(1)
            hp.paragraph_format.keep_with_next = True
            nr = hp.add_run(proj.name.strip())
            nr.bold = True
            if proj.tech_stack.strip():
                tr = hp.add_run(f"  |  {proj.tech_stack.strip()}")
                tr.font.size = Pt(9)
                tr.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
            if proj.link.strip():
                lr = hp.add_run(f"  ({proj.link.strip()})")
                lr.font.size = Pt(9)
                lr.font.color.rgb = RGBColor(0x25, 0x63, 0xEB)
            if proj.desc.strip():
                dp = doc.add_paragraph(proj.desc.strip(), style="List Bullet")
                dp.paragraph_format.space_after = Pt(1.5)
                dp.paragraph_format.left_indent = Inches(0.22)

    # Education
    edu_items = [ed for ed in data.education if (ed.degree or ed.institution)]
    if edu_items:
        _add_section_heading(doc, "Education")
        for ed in edu_items:
            ep = doc.add_paragraph()
            ep.paragraph_format.space_before = Pt(3)
            ep.paragraph_format.space_after = Pt(1)
            line = " — ".join(x for x in (ed.degree.strip(), ed.institution.strip()) if x)
            er = ep.add_run(line)
            er.bold = True
            if ed.year.strip():
                yr = ep.add_run(f"  ({ed.year.strip()})")
                yr.font.size = Pt(9.2)
                yr.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
            if ed.details.strip():
                dp = doc.add_paragraph(ed.details.strip())
                dp.paragraph_format.space_after = Pt(2)

    # Certifications
    clean_certs = [c.strip() for c in data.certifications if c and c.strip()]
    if clean_certs:
        _add_section_heading(doc, "Certifications")
        for cert in clean_certs:
            cp = doc.add_paragraph(cert, style="List Bullet")
            cp.paragraph_format.space_after = Pt(1.5)
            cp.paragraph_format.left_indent = Inches(0.22)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()
