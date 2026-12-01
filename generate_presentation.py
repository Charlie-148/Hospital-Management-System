import sys
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

def create_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6] # Blank slide layout

    # Colors
    NAVY_DARK = RGBColor(15, 23, 42)      # #0F172A
    NAVY_SLATE = RGBColor(30, 41, 59)     # #1E293B
    TEAL_PRIMARY = RGBColor(13, 148, 136) # #0D9488
    TEAL_LIGHT = RGBColor(204, 251, 241)   # #CCFBF1
    SKY_BLUE = RGBColor(14, 165, 233)     # #0EA5E9
    SKY_LIGHT = RGBColor(224, 242, 254)    # #E0F2FE
    BG_LIGHT = RGBColor(248, 250, 252)    # #F8FAFC
    CARD_BG = RGBColor(255, 255, 255)     # #FFFFFF
    CARD_BORDER = RGBColor(226, 232, 240) # #E2E8F0
    TEXT_DARK = RGBColor(15, 23, 42)      # #0F172A
    TEXT_MUTED = RGBColor(100, 116, 139)  # #64748B
    TEXT_WHITE = RGBColor(255, 255, 255)
    EMERALD = RGBColor(16, 185, 129)      # #10B981
    CORAL = RGBColor(239, 68, 68)         # #EF4444
    AMBER = RGBColor(245, 158, 11)        # #F59E0B
    PURPLE = RGBColor(139, 92, 246)       # #8B5CF6

    FONT_MAIN = "Calibri"

    def add_header(slide, title_text, category_text="HOSPITAL MANAGEMENT SYSTEM", dark_theme=False):
        # Header category badge / small text
        cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.35))
        tf_cat = cat_box.text_frame
        tf_cat.word_wrap = True
        tf_cat.margin_left = tf_cat.margin_right = tf_cat.margin_top = tf_cat.margin_bottom = 0
        p_cat = tf_cat.paragraphs[0]
        p_cat.text = category_text.upper()
        p_cat.font.name = FONT_MAIN
        p_cat.font.size = Pt(11)
        p_cat.font.bold = True
        p_cat.font.color.rgb = SKY_BLUE if dark_theme else TEAL_PRIMARY

        # Header Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.72), Inches(11.7), Inches(0.65))
        tf_title = title_box.text_frame
        tf_title.word_wrap = True
        tf_title.margin_left = tf_title.margin_right = tf_title.margin_top = tf_title.margin_bottom = 0
        p_title = tf_title.paragraphs[0]
        p_title.text = title_text
        p_title.font.name = FONT_MAIN
        p_title.font.size = Pt(24)
        p_title.font.bold = True
        p_title.font.color.rgb = TEXT_WHITE if dark_theme else NAVY_DARK

        # Top decorative accent line
        line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.4), Inches(1.8), Inches(0.04))
        line.fill.solid()
        line.fill.fore_color.rgb = SKY_BLUE if dark_theme else TEAL_PRIMARY
        line.line.color.rgb = SKY_BLUE if dark_theme else TEAL_PRIMARY

    def add_footer(slide, slide_num, total_slides=16, dark_theme=False):
        footer_box = slide.shapes.add_textbox(Inches(0.8), Inches(7.0), Inches(11.733), Inches(0.3))
        tf = footer_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.text = f"AI-Powered Smart Healthcare Platform  |  Microservices & Generative AI  |  Slide {slide_num} of {total_slides}"
        p.font.name = FONT_MAIN
        p.font.size = Pt(9.5)
        p.font.color.rgb = RGBColor(148, 163, 184) if dark_theme else TEXT_MUTED

    def set_bg(slide, color):
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
        bg.fill.solid()
        bg.fill.fore_color.rgb = color
        bg.line.fill.background()
        return bg

    def create_card(slide, left, top, width, height, bg_color=CARD_BG, border_color=CARD_BORDER):
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        card.fill.solid()
        card.fill.fore_color.rgb = bg_color
        if border_color:
            card.line.color.rgb = border_color
            card.line.width = Pt(1)
        else:
            card.line.fill.background()
        return card

    # ==========================================
    # SLIDE 1: TITLE SLIDE (DARK THEME)
    # ==========================================
    slide1 = prs.slides.add_slide(blank_layout)
    set_bg(slide1, NAVY_DARK)

    # Decorative background glows / card
    accent_bar = slide1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.8), Inches(0.12), Inches(3.6))
    accent_bar.fill.solid()
    accent_bar.fill.fore_color.rgb = TEAL_PRIMARY
    accent_bar.line.fill.background()

    # Title box
    tb = slide1.shapes.add_textbox(Inches(1.2), Inches(1.6), Inches(11.2), Inches(3.8))
    tf = tb.text_frame
    tf.word_wrap = True

    p0 = tf.paragraphs[0]
    p0.text = "NEXT-GENERATION ENTERPRISE HEALTHCARE PLATFORM"
    p0.font.name = FONT_MAIN
    p0.font.size = Pt(13)
    p0.font.bold = True
    p0.font.color.rgb = SKY_BLUE
    p0.space_after = Pt(14)

    p1 = tf.add_paragraph()
    p1.text = "AI-Powered Smart Hospital\nManagement System (HMS)"
    p1.font.name = FONT_MAIN
    p1.font.size = Pt(36)
    p1.font.bold = True
    p1.font.color.rgb = TEXT_WHITE
    p1.space_after = Pt(16)

    p2 = tf.add_paragraph()
    p2.text = "A full-stack, distributed microservices ecosystem featuring React 18, API Gateway, Redis caching, dual-OTP authentication, and an intelligent Google Gemini 3.6 Flash clinical assistant."
    p2.font.name = FONT_MAIN
    p2.font.size = Pt(14)
    p2.font.color.rgb = RGBColor(203, 213, 225)
    p2.space_after = Pt(20)

    # Badges row
    badges = [
        ("Microservices Architecture", TEAL_PRIMARY),
        ("Google Gemini AI Engine", SKY_BLUE),
        ("API Gateway (:5000)", PURPLE),
        ("Role-Based Access Control", EMERALD),
        ("Redis + MongoDB", AMBER),
    ]
    b_left = Inches(1.2)
    for text, color in badges:
        b_width = Inches(2.1)
        b_box = slide1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, b_left, Inches(5.6), b_width, Inches(0.48))
        b_box.fill.solid()
        b_box.fill.fore_color.rgb = NAVY_SLATE
        b_box.line.color.rgb = color
        b_box.line.width = Pt(1.5)
        btf = b_box.text_frame
        btf.vertical_anchor = MSO_ANCHOR.MIDDLE
        bp = btf.paragraphs[0]
        bp.alignment = PP_ALIGN.CENTER
        bp.text = text
        bp.font.name = FONT_MAIN
        bp.font.size = Pt(10)
        bp.font.bold = True
        bp.font.color.rgb = TEXT_WHITE
        b_left += Inches(2.25)

    add_footer(slide1, 1, 16, dark_theme=True)

    # ==========================================
    # SLIDE 2: EXECUTIVE SUMMARY & PROBLEM CONTEXT
    # ==========================================
    slide2 = prs.slides.add_slide(blank_layout)
    set_bg(slide2, BG_LIGHT)
    add_header(slide2, "Executive Summary & Healthcare Industry Context", "PROJECT OVERVIEW & MOTIVATION")
    add_footer(slide2, 2, 16)

    # 3 Cards side by side
    col_w = Inches(3.68)
    col_gap = Inches(0.33)
    c_top = Inches(1.7)
    c_h = Inches(4.9)

    # Card 1: The Healthcare Dilemma
    create_card(slide2, Inches(0.8), c_top, col_w, c_h)
    tb1 = slide2.shapes.add_textbox(Inches(1.0), c_top + Inches(0.2), col_w - Inches(0.4), c_h - Inches(0.4))
    tf1 = tb1.text_frame
    tf1.word_wrap = True
    p = tf1.paragraphs[0]
    p.text = "THE HEALTHCARE CHALLENGE"
    p.font.name = FONT_MAIN
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = CORAL
    p.space_after = Pt(10)

    points1 = [
        ("Legacy Monoliths: ", "Traditional hospital software suffers from single-point-of-failure vulnerabilities and sluggish updates."),
        ("Patient Waiting Friction: ", "Overcrowded reception desks, opaque doctor availability, and delayed triage cause patient dissatisfaction."),
        ("Fragmented Health Records: ", "Lab reports, doctor diagnoses, and billing data are isolated in paper files or incompatible systems."),
        ("Clinical Burnout: ", "Doctors spend up to 40% of their working hours manually recording clinical notes and prescriptions.")
    ]
    for bold_prefix, text in points1:
        p = tf1.add_paragraph()
        p.space_after = Pt(10)
        run_b = p.add_run()
        run_b.text = bold_prefix
        run_b.font.bold = True
        run_b.font.name = FONT_MAIN
        run_b.font.size = Pt(11)
        run_b.font.color.rgb = TEXT_DARK
        run_t = p.add_run()
        run_t.text = text
        run_t.font.name = FONT_MAIN
        run_t.font.size = Pt(11)
        run_t.font.color.rgb = TEXT_MUTED

    # Card 2: The HMS Solution
    create_card(slide2, Inches(0.8) + col_w + col_gap, c_top, col_w, c_h)
    tb2 = slide2.shapes.add_textbox(Inches(1.0) + col_w + col_gap, c_top + Inches(0.2), col_w - Inches(0.4), c_h - Inches(0.4))
    tf2 = tb2.text_frame
    tf2.word_wrap = True
    p = tf2.paragraphs[0]
    p.text = "OUR INNOVATIVE SOLUTION"
    p.font.name = FONT_MAIN
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = TEAL_PRIMARY
    p.space_after = Pt(10)

    points2 = [
        ("Microservices Architecture: ", "9 independently deployable backend microservices unified behind an API Gateway."),
        ("Embedded Clinical AI: ", "Google Gemini 3.6 Flash engine providing 24/7 symptom triage and plain-language prescription summaries."),
        ("End-to-End Digital Flow: ", "Self-service booking, dual-OTP verification, digital prescriptions, and transparent billing."),
        ("Multi-Role Workspaces: ", "Custom-tailored dashboards for Admins, Doctors, Patients, and Receptionists.")
    ]
    for bold_prefix, text in points2:
        p = tf2.add_paragraph()
        p.space_after = Pt(10)
        run_b = p.add_run()
        run_b.text = bold_prefix
        run_b.font.bold = True
        run_b.font.name = FONT_MAIN
        run_b.font.size = Pt(11)
        run_b.font.color.rgb = TEXT_DARK
        run_t = p.add_run()
        run_t.text = text
        run_t.font.name = FONT_MAIN
        run_t.font.size = Pt(11)
        run_t.font.color.rgb = TEXT_MUTED

    # Card 3: Key Value Propositions
    create_card(slide2, Inches(0.8) + (col_w + col_gap) * 2, c_top, col_w, c_h)
    tb3 = slide2.shapes.add_textbox(Inches(1.0) + (col_w + col_gap) * 2, c_top + Inches(0.2), col_w - Inches(0.4), c_h - Inches(0.4))
    tf3 = tb3.text_frame
    tf3.word_wrap = True
    p = tf3.paragraphs[0]
    p.text = "STRATEGIC IMPACT"
    p.font.name = FONT_MAIN
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = SKY_BLUE
    p.space_after = Pt(10)

    points3 = [
        ("99.9% Uptime Design: ", "Failure in billing or notifications never halts patient appointments or authentication."),
        ("Instant Doctor Matching: ", "AI evaluates symptoms across 10 medical specialties and links directly to verified doctors."),
        ("Bank-Grade Security: ", "Redis-backed rate limiting, JWT token revocation, and bcrypt encryption protect sensitive PHI."),
        ("Reduced Administrative Overhead: ", "Automates appointment reminders, billing invoicing, and patient record consolidation.")
    ]
    for bold_prefix, text in points3:
        p = tf3.add_paragraph()
        p.space_after = Pt(10)
        run_b = p.add_run()
        run_b.text = bold_prefix
        run_b.font.bold = True
        run_b.font.name = FONT_MAIN
        run_b.font.size = Pt(11)
        run_b.font.color.rgb = TEXT_DARK
        run_t = p.add_run()
        run_t.text = text
        run_t.font.name = FONT_MAIN
        run_t.font.size = Pt(11)
        run_t.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 3: PROBLEM STATEMENT VS. SOLUTION MATRIX
    # ==========================================
    slide3 = prs.slides.add_slide(blank_layout)
    set_bg(slide3, BG_LIGHT)
    add_header(slide3, "Problem Statement vs. Solution Matrix", "COMPARATIVE ANALYSIS")
    add_footer(slide3, 3, 16)

    # Matrix Table
    rows, cols = 5, 4
    left = Inches(0.8)
    top = Inches(1.7)
    width = Inches(11.733)
    height = Inches(4.8)

    table_shape = slide3.shapes.add_table(rows, cols, left, top, width, height)
    tbl = table_shape.table
    tbl.columns[0].width = Inches(2.2) # Dimension
    tbl.columns[1].width = Inches(3.2) # Conventional Healthcare
    tbl.columns[2].width = Inches(3.8) # AI-Powered HMS Platform
    tbl.columns[3].width = Inches(2.533) # Tangible Advantage

    headers = ["Functional Area", "Traditional System", "Our AI-Powered HMS Solution", "Core Advantage"]
    for i, h in enumerate(headers):
        cell = tbl.cell(0, i)
        cell.fill.solid()
        cell.fill.fore_color.rgb = NAVY_DARK
        p = cell.text_frame.paragraphs[0]
        p.text = h
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = TEXT_WHITE
        p.alignment = PP_ALIGN.LEFT

    matrix_data = [
        ("Patient Onboarding", "Manual paperwork, long queues, vulnerable unverified contact records.", "Self-registration with Dual-OTP email & SMS verification via Redis cache.", "Zero paper waste; verified identity in < 60s."),
        ("Medical Triage & Booking", "Patients guess which doctor to see; high rate of specialty mismatches.", "Google Gemini AI assesses symptoms across 10 specialties & connects to live doctors.", "Accurate specialty referrals; 24/7 emergency alert triage."),
        ("Clinical Records & EHR", "Siloed physical files or unsearchable disparate software databases.", "Unified digital health records, diagnosis history, and AI clinical summaries.", "Instant record retrieval; zero lost patient records."),
        ("System Architecture", "Monolithic deployment: a single bug in billing crashes the whole hospital system.", "9 microservices + API Gateway. Independent horizontal scaling and failover.", "Isolated fault domains; 99.9%+ enterprise availability.")
    ]

    for row_idx, row_content in enumerate(matrix_data, start=1):
        bg_c = CARD_BG if row_idx % 2 == 1 else RGBColor(241, 245, 249)
        for col_idx, text in enumerate(row_content):
            cell = tbl.cell(row_idx, col_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg_c
            p = cell.text_frame.paragraphs[0]
            p.text = text
            p.font.name = FONT_MAIN
            p.font.size = Pt(10)
            if col_idx == 0:
                p.font.bold = True
                p.font.color.rgb = TEAL_PRIMARY
            elif col_idx == 2:
                p.font.bold = True
                p.font.color.rgb = NAVY_DARK
            elif col_idx == 3:
                p.font.bold = True
                p.font.color.rgb = EMERALD
            else:
                p.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 4: HIGH-LEVEL ARCHITECTURE DIAGRAM
    # ==========================================
    slide4 = prs.slides.add_slide(blank_layout)
    set_bg(slide4, BG_LIGHT)
    add_header(slide4, "Distributed Microservices Architecture", "SYSTEM DESIGN & TOPOLOGY")
    add_footer(slide4, 4, 16)

    # Layer 1: Client Layer
    create_card(slide4, Inches(0.8), Inches(1.7), Inches(11.733), Inches(0.95), bg_color=CARD_BG, border_color=SKY_BLUE)
    tb_c = slide4.shapes.add_textbox(Inches(1.0), Inches(1.75), Inches(11.3), Inches(0.85))
    tfc = tb_c.text_frame
    tfc.word_wrap = True
    p = tfc.paragraphs[0]
    p.text = "CLIENT PRESENTATION LAYER  •  REACT 18 + VITE (Port 5173)"
    p.font.name = FONT_MAIN
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = SKY_BLUE
    p2 = tfc.add_paragraph()
    p2.text = "Role-Based Responsive Dashboards (Admin | Doctor | Patient | Receptionist)  •  Interactive AI Chatbot  •  Tailwind CSS UI  •  Axios Interceptors"
    p2.font.name = FONT_MAIN
    p2.font.size = Pt(10)
    p2.font.color.rgb = TEXT_MUTED

    # Layer 2: API Gateway Layer
    create_card(slide4, Inches(0.8), Inches(2.9), Inches(11.733), Inches(0.95), bg_color=CARD_BG, border_color=PURPLE)
    tb_g = slide4.shapes.add_textbox(Inches(1.0), Inches(2.95), Inches(11.3), Inches(0.85))
    tfg = tb_g.text_frame
    tfg.word_wrap = True
    p = tfg.paragraphs[0]
    p.text = "API GATEWAY & REVERSE PROXY  •  EXPRESS 5 (Port 5000)"
    p.font.name = FONT_MAIN
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = PURPLE
    p2 = tfg.add_paragraph()
    p2.text = "Centralized Reverse Proxy Routing  •  Swagger OpenAPI Docs (/api-docs)  •  JWT Auth Header Forwarding  •  Rate Limiting  •  Health Check Aggregator (/health)"
    p2.font.name = FONT_MAIN
    p2.font.size = Pt(10)
    p2.font.color.rgb = TEXT_MUTED

    # Layer 3: Microservices Grid (3x3 or 9 cards)
    grid_top = Inches(4.1)
    grid_w = Inches(2.15)
    grid_h = Inches(1.3)
    grid_gap = Inches(0.245)

    services_info = [
        ("Auth Service", ":5001", "JWT, bcrypt, Redis OTP, Account Lockout", TEAL_PRIMARY),
        ("Patient Service", ":5002", "Demographics, Allergies, Blood Group, History", TEAL_PRIMARY),
        ("Doctor Service", ":5003", "Specialty, Schedules, Experience, Fees", TEAL_PRIMARY),
        ("Appointment", ":5004", "Slots, Booking, Conflict Check, Reschedule", SKY_BLUE),
        ("Prescription", ":5005", "Digital Meds, Dosage, Intake Instructions", SKY_BLUE),
        ("Medical Records", ":5006", "Diagnoses, Clinical Notes, Attachments", SKY_BLUE),
        ("Notifications", ":5007", "Automated SMS, Email Booking Alerts", AMBER),
        ("Billing Service", ":5008", "Invoicing, Payment Status, Fee Breakdown", AMBER),
        ("AI Service", ":5010", "Gemini 3.6 Flash, Triage, Doctor Matcher", CORAL),
    ]

    for idx, (s_name, s_port, s_desc, s_color) in enumerate(services_info):
        row = idx // 5 if idx < 5 else 1
        col = idx if idx < 5 else idx - 5
        c_left = Inches(0.8) + col * (grid_w + grid_gap)
        c_top = grid_top if row == 0 else grid_top + grid_h + Inches(0.18)
        
        # When idx >= 5 (4 cards in row 2), center them slightly or span
        if row == 1:
            c_left = Inches(1.4) + (idx - 5) * (Inches(2.45) + Inches(0.22))
            c_w = Inches(2.45)
        else:
            c_w = grid_w

        create_card(slide4, c_left, c_top, c_w, grid_h, bg_color=CARD_BG, border_color=s_color)
        tb_s = slide4.shapes.add_textbox(c_left + Inches(0.1), c_top + Inches(0.1), c_w - Inches(0.2), grid_h - Inches(0.2))
        tfs = tb_s.text_frame
        tfs.word_wrap = True
        p = tfs.paragraphs[0]
        p.text = f"{s_name} ({s_port})"
        p.font.name = FONT_MAIN
        p.font.size = Pt(10)
        p.font.bold = True
        p.font.color.rgb = s_color
        p2 = tfs.add_paragraph()
        p2.text = s_desc
        p2.font.name = FONT_MAIN
        p2.font.size = Pt(8.5)
        p2.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 5: API GATEWAY - CENTRAL TRAFFIC CONTROLLER
    # ==========================================
    slide5 = prs.slides.add_slide(blank_layout)
    set_bg(slide5, BG_LIGHT)
    add_header(slide5, "API Gateway: The Unified Edge & Reverse Proxy", "INFRASTRUCTURE & ROUTING")
    add_footer(slide5, 5, 16)

    # 4 Feature Columns
    gw_w = Inches(2.7)
    gw_gap = Inches(0.31)
    gw_top = Inches(1.7)
    gw_h = Inches(4.9)

    gw_features = [
        ("REVERSE PROXY & ROUTING", PURPLE, [
            ("Unified Entry Point: ", "Client apps communicate exclusively through Port 5000, eliminating direct exposure of microservices."),
            ("http-proxy-middleware: ", "Routes incoming URL paths (/api/auth, /api/patients, /api/appointments) dynamically to internal service hosts."),
            ("Header Forwarding: ", "Preserves authorization tokens, x-request-id, and client metadata across service hops.")
        ]),
        ("SECURITY & ACCESS GUARD", CORAL, [
            ("Centralized Rate Limiting: ", "Express-rate-limit shields downstream endpoints from DDoS, credential stuffing, and bot queries."),
            ("CORS & Helmet: ", "Strict CORS origins and HTTP security headers prevent cross-site scripting and unauthorized domain calls."),
            ("Token Inspection: ", "Intercepts unauthorized incoming requests before they reach core medical or billing records.")
        ]),
        ("SWAGGER OPENAPI DOCS", TEAL_PRIMARY, [
            ("Interactive UI (/api-docs): ", "Consolidated interactive API documentation exposing schemas and endpoints for all microservices."),
            ("Developer Sandboxing: ", "Frontend engineers and integrations can test endpoints directly in the browser with sample payloads."),
            ("Standardized Specifications: ", "Ensures consistent RESTful design, HTTP status codes, and error payloads across teams.")
        ]),
        ("HEALTH MONITORING", EMERALD, [
            ("Aggregated Health Check: ", "/health endpoint queries all 9 downstream services asynchronously in parallel."),
            ("Instant Dependency Status: ", "Reports individual status (up/down) and latency for auth, doctor, billing, and AI services."),
            ("Zero Cascade Failures: ", "If one non-critical service fails, the gateway degrades gracefully without crashing the platform.")
        ])
    ]

    for idx, (title, color, items) in enumerate(gw_features):
        c_left = Inches(0.8) + idx * (gw_w + gw_gap)
        create_card(slide5, c_left, gw_top, gw_w, gw_h)
        tb = slide5.shapes.add_textbox(c_left + Inches(0.18), gw_top + Inches(0.2), gw_w - Inches(0.36), gw_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(10)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(10)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(10)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 6: MICROSERVICES DEEP DIVE (PART 1: CORE IDENTITY & PROVIDERS)
    # ==========================================
    slide6 = prs.slides.add_slide(blank_layout)
    set_bg(slide6, BG_LIGHT)
    add_header(slide6, "Microservices Breakdown: Identity & Medical Providers", "MICROSERVICES DEEP DIVE (PART 1)")
    add_footer(slide6, 6, 16)

    # 3 Cards for Auth, Patient, Doctor
    c3_w = Inches(3.68)
    c3_gap = Inches(0.33)
    c3_top = Inches(1.7)
    c3_h = Inches(4.9)

    core_services = [
        ("AUTH SERVICE (:5001)", TEAL_PRIMARY, [
            ("Dual-OTP Identity Verification: ", "Verifies user email & SMS with short-lived OTP tokens stored in Redis with automated TTL expiration."),
            ("JWT Authentication & Refresh Tokens: ", "Signs secure, stateless JWT tokens containing user role, expiry, and payload data."),
            ("Brute-Force Account Protection: ", "Monitors failed login attempts; triggers temporary account locking (lockUntil) upon 5 failed attempts."),
            ("Password History Enforcer: ", "Stores hashed password history to prohibit password recycling."),
            ("Role Governance: ", "Strict RBAC tagging for ADMIN, DOCTOR, PATIENT, RECEPTIONIST, NURSE.")
        ]),
        ("PATIENT SERVICE (:5002)", SKY_BLUE, [
            ("Holistic Patient Profiles: ", "Captures demographics, emergency contact phone, relationship, blood group, and address."),
            ("Clinical Background Tracking: ", "Maintains persistent arrays of chronic diseases, diagnosed allergies, and prior surgical procedures."),
            ("Privacy & Access Control: ", "Restricts medical record editing to authorized physicians while granting patients read access."),
            ("Unique Medical Identification: ", "Generates standardized patient reference IDs for seamless cross-service referencing.")
        ]),
        ("DOCTOR SERVICE (:5003)", PURPLE, [
            ("Specialist Directory: ", "Manages specialized doctors categorized across Cardiology, Orthopedics, Pediatrics, Dermatology, etc."),
            ("Qualification & Credentialing: ", "Stores clinical degrees (MBBS, MD, MS), years of clinical experience, and license verification."),
            ("Availability & Slot Calendars: ", "Maintains working days, morning/evening shifts, consultation durations, and real-time active status."),
            ("Dynamic Pricing: ", "Configures consultation charges used directly by the billing and appointment services.")
        ])
    ]

    for idx, (title, color, items) in enumerate(core_services):
        c_left = Inches(0.8) + idx * (c3_w + c3_gap)
        create_card(slide6, c_left, c3_top, c3_w, c3_h)
        tb = slide6.shapes.add_textbox(c_left + Inches(0.2), c3_top + Inches(0.2), c3_w - Inches(0.4), c3_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(12)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(9)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(10)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(10)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 7: MICROSERVICES DEEP DIVE (PART 2: CLINICAL & FINANCIAL)
    # ==========================================
    slide7 = prs.slides.add_slide(blank_layout)
    set_bg(slide7, BG_LIGHT)
    add_header(slide7, "Microservices Breakdown: Clinical & Operations", "MICROSERVICES DEEP DIVE (PART 2)")
    add_footer(slide7, 7, 16)

    # 4 Cards for Appointment, Prescription, Medical Records, Billing & Notification
    c4_w = Inches(2.7)
    c4_gap = Inches(0.31)
    c4_top = Inches(1.7)
    c4_h = Inches(4.9)

    clinical_services = [
        ("APPOINTMENT (:5004)", SKY_BLUE, [
            ("Intelligent Slot Locking: ", "Prevents double-booking by enforcing atomic slot validation per doctor and timeslot."),
            ("Lifecycle Management: ", "Tracks progression: PENDING -> CONFIRMED -> COMPLETED -> CANCELLED."),
            ("Rescheduling Engine: ", "Allows seamless moving of appointments with automatic notification triggers.")
        ]),
        ("PRESCRIPTION (:5005)", TEAL_PRIMARY, [
            ("Digital Rx Generation: ", "Eliminates illegible handwriting with structured digital prescriptions."),
            ("Pharmacological Details: ", "Tracks medication name, exact dosage, intake frequency, duration, and dietary directions."),
            ("AI Simplification Link: ", "Feeds directly into the AI service to produce layperson medication guides.")
        ]),
        ("MEDICAL RECORDS (:5006)", PURPLE, [
            ("Longitudinal Health Records: ", "Chronological history of diagnoses, physician clinical notes, and treatments."),
            ("Diagnostic Attachments: ", "Stores references to lab test reports, radiology scans, and pathology results."),
            ("Doctor-to-Doctor Handoffs: ", "Enables seamless referral reviews when patients consult multiple specialists.")
        ]),
        ("BILLING & ALERTS (:5008/:5007)", AMBER, [
            ("Itemized Invoicing: ", "Consolidates doctor consultation fees, diagnostic lab fees, and medicine charges."),
            ("Payment Status Tracking: ", "Supports PENDING, PARTIAL, and PAID states with invoice PDF generation."),
            ("Omnichannel Alerts: ", "Notification service sends email and SMS booking confirmations & reminders.")
        ])
    ]

    for idx, (title, color, items) in enumerate(clinical_services):
        c_left = Inches(0.8) + idx * (c4_w + c4_gap)
        create_card(slide7, c_left, c4_top, c4_w, c4_h)
        tb = slide7.shapes.add_textbox(c_left + Inches(0.18), c4_top + Inches(0.2), c4_w - Inches(0.36), c4_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(10)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(10)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(10)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 8: CLINICAL AI ASSISTANT - GEMINI 3.6 FLASH
    # ==========================================
    slide8 = prs.slides.add_slide(blank_layout)
    set_bg(slide8, BG_LIGHT)
    add_header(slide8, "Intelligent Clinical AI: Google Gemini 3.6 Flash Engine", "ARTIFICIAL INTELLIGENCE & TRIAGE")
    add_footer(slide8, 8, 16)

    # 2 Big Columns: Left = Architecture & Fallback; Right = 4 Capabilities
    col_left_w = Inches(5.6)
    col_right_w = Inches(5.8)
    ai_top = Inches(1.7)
    ai_h = Inches(4.9)

    # Left Container: Dual-Engine Architecture
    create_card(slide8, Inches(0.8), ai_top, col_left_w, ai_h)
    tb_l = slide8.shapes.add_textbox(Inches(1.0), ai_top + Inches(0.2), col_left_w - Inches(0.4), ai_h - Inches(0.4))
    tfl = tb_l.text_frame
    tfl.word_wrap = True

    p = tfl.paragraphs[0]
    p.text = "HYBRID DUAL-ENGINE AI ARCHITECTURE"
    p.font.name = FONT_MAIN
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = TEAL_PRIMARY
    p.space_after = Pt(10)

    ai_left_points = [
        ("Primary Engine - Google Gemini 3.6 Flash: ", "Utilizes Google's state-of-the-art GenAI SDK (@google/genai) to engage in multi-turn natural language dialogue with patients, extracting severity, duration, and aggravating factors."),
        ("Resilient Rule-Based Fallback Engine: ", "If external API timeouts or network disconnects occur, the system automatically falls back to an internal clinical guidance engine covering 10 medical specialties."),
        ("Zero Hallucination Doctor Linking: ", "Unlike generic chat bots that invent names, the AI service queries the live Doctor Service database (:5003) to recommend real, available specialists with their exact hospital credentials."),
        ("Medical Safety Guardrails: ", "Built-in disclaimers clarify that AI insights are educational guidelines and do not replace formal clinical diagnosis.")
    ]
    for bold_p, desc in ai_left_points:
        p_item = tfl.add_paragraph()
        p_item.space_after = Pt(9)
        rb = p_item.add_run()
        rb.text = bold_p
        rb.font.name = FONT_MAIN
        rb.font.size = Pt(10.5)
        rb.font.bold = True
        rb.font.color.rgb = NAVY_DARK
        rt = p_item.add_run()
        rt.text = desc
        rt.font.name = FONT_MAIN
        rt.font.size = Pt(10.5)
        rt.font.color.rgb = TEXT_MUTED

    # Right Container: 4 Specialized AI Capabilities
    create_card(slide8, Inches(6.733), ai_top, col_right_w, ai_h)
    tb_r = slide8.shapes.add_textbox(Inches(6.933), ai_top + Inches(0.2), col_right_w - Inches(0.4), ai_h - Inches(0.4))
    tfr = tb_r.text_frame
    tfr.word_wrap = True

    p = tfr.paragraphs[0]
    p.text = "CORE CLINICAL AI CAPABILITIES"
    p.font.name = FONT_MAIN
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = SKY_BLUE
    p.space_after = Pt(10)

    ai_right_points = [
        ("🚨 Emergency Red-Flag Detection: ", "Instantly flags life-threatening symptoms (crushing chest pain, left arm radiation, sudden facial droop, severe trauma) and issues bold 24/7 ER hotline instructions."),
        ("👨‍⚕️ 10-Specialty Clinical Triage: ", "Categorizes patient complaints into Orthopedics, Cardiology, Dermatology, Pediatrics, Gastroenterology, Pulmonology, Neurology, ENT, Ophthalmology, or General Medicine."),
        ("💊 Layperson Prescription Explainer: ", "Translates complex medical abbreviations and pharmacological terms into easy-to-understand daily schedules with meal reminders."),
        ("📋 Clinical Record Summarizer: ", "Summarizes lengthy longitudinal patient charts into succinct executive clinical briefs for attending physicians.")
    ]
    for bold_p, desc in ai_right_points:
        p_item = tfr.add_paragraph()
        p_item.space_after = Pt(9)
        rb = p_item.add_run()
        rb.text = bold_p
        rb.font.name = FONT_MAIN
        rb.font.size = Pt(10.5)
        rb.font.bold = True
        rb.font.color.rgb = NAVY_DARK
        rt = p_item.add_run()
        rt.text = desc
        rt.font.name = FONT_MAIN
        rt.font.size = Pt(10.5)
        rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 9: ROLE-BASED ACCESS CONTROL & USER PERSONAS
    # ==========================================
    slide9 = prs.slides.add_slide(blank_layout)
    set_bg(slide9, BG_LIGHT)
    add_header(slide9, "Role-Based Access Control & User Experiences", "USER PERSONAS & WORKSPACES")
    add_footer(slide9, 9, 16)

    # 4 Persona Cards
    p_w = Inches(2.7)
    p_gap = Inches(0.31)
    p_top = Inches(1.7)
    p_h = Inches(4.9)

    personas = [
        ("ADMINISTRATOR", CORAL, [
            ("Platform Governance: ", "Complete oversight of hospital microservices, user accounts, and system configuration."),
            ("Analytics & Metrics: ", "Hospital-wide operational statistics: daily revenue, bed occupancy, appointment totals."),
            ("Staff & Doctor Roster: ", "Verify doctor licenses, configure departments, and manage staff roles.")
        ]),
        ("DOCTOR / PHYSICIAN", TEAL_PRIMARY, [
            ("Patient Queues: ", "Daily appointment schedule, incoming patient queue, and check-in status."),
            ("EHR Access: ", "Review complete patient longitudinal health records, prior diagnoses, and lab results."),
            ("Digital Prescriptions: ", "One-click generation of digital prescriptions and clinical consultation notes.")
        ]),
        ("PATIENT / CITIZEN", SKY_BLUE, [
            ("AI Symptom Consultation: ", "Engage 24/7 with the clinical AI assistant for instant triage and advice."),
            ("Self-Service Booking: ", "Browse verified doctors, filter by specialty, and pick preferred time slots."),
            ("Personal Health Record: ", "Access lab reports, digital prescriptions, and itemized billing invoices.")
        ]),
        ("RECEPTIONIST / STAFF", AMBER, [
            ("Front-Desk Check-In: ", "Rapid check-in of arriving patients and queue status updates."),
            ("Walk-In Bookings: ", "Assists patients unable to use digital apps with manual slot scheduling."),
            ("Billing & Cash Collection: ", "Process payment transactions, mark invoices as settled, and print receipts.")
        ])
    ]

    for idx, (title, color, items) in enumerate(personas):
        c_left = Inches(0.8) + idx * (p_w + p_gap)
        create_card(slide9, c_left, p_top, p_w, p_h)
        tb = slide9.shapes.add_textbox(c_left + Inches(0.18), p_top + Inches(0.2), p_w - Inches(0.36), p_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(10)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(10)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(10)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 10: END-TO-END PATIENT WORKFLOW
    # ==========================================
    slide10 = prs.slides.add_slide(blank_layout)
    set_bg(slide10, BG_LIGHT)
    add_header(slide10, "End-to-End Patient Journey & Clinical Data Flow", "LIFECYCLE WORKFLOW")
    add_footer(slide10, 10, 16)

    # 6 Step Horizontal Flow
    flow_steps = [
        ("STEP 1", "Registration & Dual-OTP", "Patient registers online; verifies email & SMS via Redis OTP tokens.", TEAL_PRIMARY),
        ("STEP 2", "AI Clinical Triage", "Patient describes symptoms to Gemini AI; receives specialty guidance & doctor list.", SKY_BLUE),
        ("STEP 3", "Slot Booking & Alerts", "Patient books verified doctor slot; notification service triggers SMS & email confirmations.", PURPLE),
        ("STEP 4", "Doctor Consultation", "Doctor reviews medical records, conducts examination, and updates clinical notes.", AMBER),
        ("STEP 5", "Digital Rx & AI Guide", "Doctor issues e-Prescription; AI generates plain-language patient medication explainer.", EMERALD),
        ("STEP 6", "Billing & Discharge", "Consolidated invoice generated; payment recorded; patient receives receipt and follow-up alerts.", NAVY_SLATE)
    ]

    step_w = Inches(1.8)
    step_gap = Inches(0.18)
    step_top = Inches(1.8)
    step_h = Inches(4.7)

    for idx, (step_num, title, desc, color) in enumerate(flow_steps):
        s_left = Inches(0.8) + idx * (step_w + step_gap)
        create_card(slide10, s_left, step_top, step_w, step_h, bg_color=CARD_BG, border_color=color)

        tb = slide10.shapes.add_textbox(s_left + Inches(0.12), step_top + Inches(0.18), step_w - Inches(0.24), step_h - Inches(0.36))
        tf = tb.text_frame
        tf.word_wrap = True

        p0 = tf.paragraphs[0]
        p0.text = step_num
        p0.font.name = FONT_MAIN
        p0.font.size = Pt(10)
        p0.font.bold = True
        p0.font.color.rgb = color
        p0.space_after = Pt(6)

        p1 = tf.add_paragraph()
        p1.text = title
        p1.font.name = FONT_MAIN
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = TEXT_DARK
        p1.space_after = Pt(10)

        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.name = FONT_MAIN
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 11: SECURITY, DATA PRIVACY & COMPLIANCE
    # ==========================================
    slide11 = prs.slides.add_slide(blank_layout)
    set_bg(slide11, BG_LIGHT)
    add_header(slide11, "Healthcare Security, Data Privacy & Reliability", "SECURITY & COMPLIANCE")
    add_footer(slide11, 11, 16)

    # 3 Large Cards
    sec_w = Inches(3.68)
    sec_gap = Inches(0.33)
    sec_top = Inches(1.7)
    sec_h = Inches(4.9)

    sec_cards = [
        ("AUTHENTICATION & ACCESS", TEAL_PRIMARY, [
            ("Stateless JWT Tokens: ", "Cryptographically signed JSON Web Tokens containing role, userId, and strict expiration times."),
            ("Redis-Backed OTPs: ", "Single-use verification codes expire in minutes, preventing replay and brute-force attacks."),
            ("Account Lockout Protection: ", "Temporary lockout enforced via lockUntil field after consecutive failed login attempts."),
            ("Password Salt & Hashing: ", "Bcrypt hashing with salt rounds ensures passwords are never stored in plaintext.")
        ]),
        ("DATA PRIVACY & HIPAA ALIGNMENT", SKY_BLUE, [
            ("Granular Role Separation: ", "Doctors access only assigned patients; receptionists cannot view confidential clinical diagnosis notes."),
            ("Isolated Service Datastores: ", "Services do not share monolithic databases, enforcing medical data boundaries."),
            ("Audit Logging & Tracking: ", "x-request-id generated at Gateway traces requests across microservices for accountability."),
            ("Zero Plaintext Storage: ", "Sensitive credentials and API keys managed exclusively through secured environment variables.")
        ]),
        ("NETWORK & INFRASTRUCTURE DEFENSE", PURPLE, [
            ("Express-Rate-Limiter: ", "Protects all public and sensitive gateway routes against DDoS attacks and scraper bots."),
            ("Helmet Security Headers: ", "Sets secure HTTP response headers (Content-Security-Policy, X-Frame-Options, HSTS)."),
            ("Strict CORS Policies: ", "Restricts cross-origin requests exclusively to whitelisted frontend origin domains."),
            ("Graceful Error Handling: ", "Sanitized error messages prevent internal stack trace leaks to client browsers.")
        ])
    ]

    for idx, (title, color, items) in enumerate(sec_cards):
        c_left = Inches(0.8) + idx * (sec_w + sec_gap)
        create_card(slide11, c_left, sec_top, sec_w, sec_h)
        tb = slide11.shapes.add_textbox(c_left + Inches(0.2), sec_top + Inches(0.2), sec_w - Inches(0.4), sec_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(10)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(10)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(10)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 12: TECHNICAL STACK & ARCHITECTURE MAP
    # ==========================================
    slide12 = prs.slides.add_slide(blank_layout)
    set_bg(slide12, BG_LIGHT)
    add_header(slide12, "Technology Stack & Enterprise Tools", "ENGINEERING FOUNDATION")
    add_footer(slide12, 12, 16)

    # 4 Tech Columns: Frontend, Backend, Databases, AI/DevOps
    t_w = Inches(2.7)
    t_gap = Inches(0.31)
    t_top = Inches(1.7)
    t_h = Inches(4.9)

    tech_columns = [
        ("FRONTEND ECOSYSTEM", SKY_BLUE, [
            ("React 18: ", "Modern component-based UI with hooks, virtual DOM, and clean state management."),
            ("Vite 6: ", "Ultra-fast Next-Gen frontend build tooling and instant Hot Module Replacement (HMR)."),
            ("Tailwind CSS: ", "Utility-first design system enabling responsive, hospital-grade accessible UI."),
            ("Lucide React: ", "Modern, clean icon set representing clinical, calendar, and operational actions."),
            ("Axios & Interceptors: ", "Centralized HTTP client attaching JWT tokens and catching 401 unauth errors.")
        ]),
        ("BACKEND MICROSERVICES", TEAL_PRIMARY, [
            ("Node.js 18+ / 23+: ", "High-concurrency, non-blocking asynchronous event loop runtime."),
            ("Express.js 5: ", "Minimalist, robust web framework powering the Gateway and all 9 microservices."),
            ("http-proxy-middleware: ", "High-performance reverse proxy routing for distributed microservice traffic."),
            ("Swagger UI & OpenAPI: ", "Automated interactive API documentation hosted centrally at :5000/api-docs."),
            ("JWT & Bcrypt: ", "Industry-standard cryptographic token authentication and secure password hashing.")
        ]),
        ("PERSISTENCE & CACHING", AMBER, [
            ("MongoDB: ", "Document-oriented NoSQL database providing flexible schemas for health records and bills."),
            ("Mongoose ODM: ", "Schema validation, middleware hooks, and strong typing for data integrity."),
            ("Redis In-Memory Store: ", "High-speed key-value cache for OTP token lifecycles and rate limiter counters."),
            ("Connection Pooling: ", "Optimized persistent database connections across all microservices.")
        ]),
        ("AI, DEVOPS & INFRA", PURPLE, [
            ("Google GenAI SDK: ", "Direct integration with Gemini 3.6 Flash model for symptom triage and Rx guides."),
            ("Docker & Docker Compose: ", "Containerized local dependencies for MongoDB, Redis, and multi-service orchestration."),
            ("Concurrently Runner: ", "Single-command ('npm run dev') boots Gateway, 9 services, and frontend in parallel."),
            ("Resend Email API: ", "Modern transactional email delivery for OTPs and appointment updates.")
        ])
    ]

    for idx, (title, color, items) in enumerate(tech_columns):
        c_left = Inches(0.8) + idx * (t_w + t_gap)
        create_card(slide12, c_left, t_top, t_w, t_h)
        tb = slide12.shapes.add_textbox(c_left + Inches(0.18), t_top + Inches(0.2), t_w - Inches(0.36), t_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(9)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(9.5)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(9.5)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 13: TESTING, QA & VERIFICATION
    # ==========================================
    slide13 = prs.slides.add_slide(blank_layout)
    set_bg(slide13, BG_LIGHT)
    add_header(slide13, "Automated Testing, Verification & Quality Assurance", "QUALITY ASSURANCE & RELIABILITY")
    add_footer(slide13, 13, 16)

    # 3 Cards for Test Suites
    q_w = Inches(3.68)
    q_gap = Inches(0.33)
    q_top = Inches(1.7)
    q_h = Inches(4.9)

    test_suites = [
        ("END-TO-END FLOW TESTING", TEAL_PRIMARY, [
            ("test-complete-flow.js: ", "Executes automated end-to-end journey from user registration, OTP check, doctor search, appointment booking, to billing creation."),
            ("verify-dashboards-e2e.js: ", "Validates API responses and data integrity across all 4 role dashboards (Admin, Doctor, Patient, Receptionist)."),
            ("test-consecutive.js: ", "Simulates back-to-back appointment bookings and verifies slot conflict resolution.")
        ]),
        ("AUTHENTICATION & SECURITY TESTS", CORAL, [
            ("test-redis-otp-flow.js: ", "Tests Redis key generation, automated TTL expiry, verification validation, and retry limits."),
            ("test-multi-user-registration.js: ", "Simulates concurrent registration of multiple user roles, preventing race conditions."),
            ("verify-otp-full-flow.js: ", "Validates dual-OTP flows, resend logic, and account lockout after repeated invalid entries.")
        ]),
        ("AI TRIAGE & DATA SEEDING", PURPLE, [
            ("test-multiturn.js & test-recommendations.js: ", "Simulates multi-turn conversations with the AI Assistant, verifying that doctor recommendations match database records."),
            ("seed.js & generate-hospital-dataset.js: ", "Seeds rich, realistic hospital datasets: 20+ specialized doctors, clinical schedules, patient profiles, and medical records."),
            ("verify-med-and-bills.js: ", "Ensures medical records link correctly to prescriptions and generated billing line items.")
        ])
    ]

    for idx, (title, color, items) in enumerate(test_suites):
        c_left = Inches(0.8) + idx * (q_w + q_gap)
        create_card(slide13, c_left, q_top, q_w, q_h)
        tb = slide13.shapes.add_textbox(c_left + Inches(0.2), q_top + Inches(0.2), q_w - Inches(0.4), q_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(10)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(10)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(10)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 14: KEY INNOVATIONS & COMPETITIVE ADVANTAGES
    # ==========================================
    slide14 = prs.slides.add_slide(blank_layout)
    set_bg(slide14, BG_LIGHT)
    add_header(slide14, "Key Innovations & Competitive Advantages", "DISTINCTIVE VALUE")
    add_footer(slide14, 14, 16)

    # 4 Cards Grid (2x2)
    grid2_w = Inches(5.7)
    grid2_h = Inches(2.3)
    grid2_top1 = Inches(1.7)
    grid2_top2 = Inches(4.25)
    grid2_left1 = Inches(0.8)
    grid2_left2 = Inches(6.833)

    innovations = [
        ("GROUNDED AI WITH ZERO HALLUCINATIONS", TEAL_PRIMARY, grid2_left1, grid2_top1,
         "Unlike typical chatbot wrappers that hallucinate fictional doctors, our AI service dynamically queries the live doctor microservice database. It suggests only real, credentialed hospital doctors with verifiable open appointment slots."),
        
        ("RESILIENT HYBRID TRIAGE FALLBACK", SKY_BLUE, grid2_left2, grid2_top1,
         "Equipped with a built-in clinical rule-based fallback engine covering 10 medical specialties. If external cloud LLM connections experience network latency or rate limits, the platform guarantees uninterrupted 24/7 patient guidance."),
        
        ("DECOUPLED RESILIENT MICROSERVICES", PURPLE, grid2_left1, grid2_top2,
         "Each domain service (Auth, Patient, Doctor, Appointment, Records, Billing, AI) operates independently. High traffic in the AI assistant or billing generation never slows down emergency admissions or patient authentication."),
        
        ("ENTERPRISE IDENTITY WITH DUAL-OTP", AMBER, grid2_left2, grid2_top2,
         "Combines modern JWT stateless security with Redis-backed Dual-OTP email and SMS verification, account lockout protection against brute force, password history tracking, and strict role-based route guards across all tiers.")
    ]

    for title, color, l, t, desc in innovations:
        create_card(slide14, l, t, grid2_w, grid2_h)
        tb = slide14.shapes.add_textbox(l + Inches(0.2), t + Inches(0.18), grid2_w - Inches(0.4), grid2_h - Inches(0.36))
        tf = tb.text_frame
        tf.word_wrap = True
        p0 = tf.paragraphs[0]
        p0.text = title
        p0.font.name = FONT_MAIN
        p0.font.size = Pt(11)
        p0.font.bold = True
        p0.font.color.rgb = color
        p0.space_after = Pt(8)

        p1 = tf.add_paragraph()
        p1.text = desc
        p1.font.name = FONT_MAIN
        p1.font.size = Pt(10.5)
        p1.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 15: FUTURE SCOPE & STRATEGIC ROADMAP
    # ==========================================
    slide15 = prs.slides.add_slide(blank_layout)
    set_bg(slide15, BG_LIGHT)
    add_header(slide15, "Future Roadmap & Strategic Enhancements", "LOOKING AHEAD")
    add_footer(slide15, 15, 16)

    # 4 Horizon Cards
    r_w = Inches(2.7)
    r_gap = Inches(0.31)
    r_top = Inches(1.7)
    r_h = Inches(4.9)

    roadmap_items = [
        ("PHASE 1: TELEMEDICINE", TEAL_PRIMARY, [
            ("WebRTC Video Consultations: ", "Direct in-browser encrypted video calling between doctors and patients."),
            ("Virtual Waiting Room: ", "Automated digital queue notifying patients when the doctor is ready."),
            ("In-Call Chat & Screen Sharing: ", "Doctors can review radiology scans live during consultations.")
        ]),
        ("PHASE 2: IOT & VITALS", SKY_BLUE, [
            ("Wearable Sync: ", "Integrate with Apple Health, Fitbit, and hospital bedside monitors."),
            ("Real-time Alerting: ", "Trigger automated nurse alerts if patient heart rate or blood oxygen drops below safe levels."),
            ("ICU Telemetry: ", "Continuous remote telemetry feeds directly into patient medical records.")
        ]),
        ("PHASE 3: INSURANCE CLAIMS", PURPLE, [
            ("Automated Adjudication: ", "Direct integration with healthcare insurance clearinghouses (FHIR / HL7 APIs)."),
            ("Real-Time Eligibility: ", "Instant verification of patient co-pay, deductible, and coverage limits."),
            ("Paperless Claim Processing: ", "Generates standardized digital insurance claims upon bill settlement.")
        ]),
        ("PHASE 4: MULTI-HOSPITAL TENANCY", AMBER, [
            ("Hospital Network Mesh: ", "Centralized management of multi-branch hospital chains and franchises."),
            ("Cross-Facility Health Records: ", "Patients can visit any hospital branch while their EHR transfers seamlessly."),
            ("Federated Analytics: ", "Enterprise analytics for hospital leadership tracking multi-site performance.")
        ])
    ]

    for idx, (title, color, items) in enumerate(roadmap_items):
        c_left = Inches(0.8) + idx * (r_w + r_gap)
        create_card(slide15, c_left, r_top, r_w, r_h)
        tb = slide15.shapes.add_textbox(c_left + Inches(0.18), r_top + Inches(0.2), r_w - Inches(0.36), r_h - Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_MAIN
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        p.space_after = Pt(12)

        for bold_p, desc in items:
            p_item = tf.add_paragraph()
            p_item.space_after = Pt(10)
            rb = p_item.add_run()
            rb.text = bold_p
            rb.font.name = FONT_MAIN
            rb.font.size = Pt(10)
            rb.font.bold = True
            rb.font.color.rgb = TEXT_DARK
            rt = p_item.add_run()
            rt.text = desc
            rt.font.name = FONT_MAIN
            rt.font.size = Pt(10)
            rt.font.color.rgb = TEXT_MUTED

    # ==========================================
    # SLIDE 16: CONCLUSION, SYSTEM DEMO & Q&A (DARK THEME)
    # ==========================================
    slide16 = prs.slides.add_slide(blank_layout)
    set_bg(slide16, NAVY_DARK)

    # Accent Bar
    accent_bar16 = slide16.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.5), Inches(0.12), Inches(3.8))
    accent_bar16.fill.solid()
    accent_bar16.fill.fore_color.rgb = TEAL_PRIMARY
    accent_bar16.line.fill.background()

    # Title box
    tb16 = slide16.shapes.add_textbox(Inches(1.2), Inches(1.4), Inches(11.2), Inches(4.0))
    tf16 = tb16.text_frame
    tf16.word_wrap = True

    p0 = tf16.paragraphs[0]
    p0.text = "PROJECT SUMMARY & NEXT-GENERATION HEALTHCARE"
    p0.font.name = FONT_MAIN
    p0.font.size = Pt(13)
    p0.font.bold = True
    p0.font.color.rgb = SKY_BLUE
    p0.space_after = Pt(10)

    p1 = tf16.add_paragraph()
    p1.text = "A Milestone in Modern Smart Healthcare"
    p1.font.name = FONT_MAIN
    p1.font.size = Pt(32)
    p1.font.bold = True
    p1.font.color.rgb = TEXT_WHITE
    p1.space_after = Pt(14)

    p2 = tf16.add_paragraph()
    p2.text = "The AI-Powered Smart Hospital Management System successfully demonstrates how distributed microservices, robust API gateways, and state-of-the-art Generative AI unite to deliver faster clinical triage, eliminate administrative bottlenecks, and protect patient health data with enterprise-grade security."
    p2.font.name = FONT_MAIN
    p2.font.size = Pt(13.5)
    p2.font.color.rgb = RGBColor(203, 213, 225)
    p2.space_after = Pt(20)

    # Live Endpoints Card on Dark Slide
    create_card(slide16, Inches(1.2), Inches(4.5), Inches(10.9), Inches(1.8), bg_color=NAVY_SLATE, border_color=TEAL_PRIMARY)
    tb_ep = slide16.shapes.add_textbox(Inches(1.5), Inches(4.6), Inches(10.3), Inches(1.6))
    tf_ep = tb_ep.text_frame
    tf_ep.word_wrap = True

    pep_title = tf_ep.paragraphs[0]
    pep_title.text = "PLATFORM DEMONSTRATION & ACCESS POINTS"
    pep_title.font.name = FONT_MAIN
    pep_title.font.size = Pt(11)
    pep_title.font.bold = True
    pep_title.font.color.rgb = TEAL_PRIMARY
    pep_title.space_after = Pt(8)

    endpoints_list = [
        ("React Frontend Application: ", "http://localhost:5173 (Dashboards for Admin, Doctor, Patient, Receptionist)"),
        ("API Gateway Endpoint: ", "http://localhost:5000 (Central routing, auth verification & reverse proxy)"),
        ("Swagger OpenAPI Documentation: ", "http://localhost:5000/api-docs (Interactive API sandbox)"),
        ("System Health Monitor: ", "http://localhost:5000/health (Real-time microservices heartbeat check)")
    ]
    for bold_ep, url_ep in endpoints_list:
        p_ep = tf_ep.add_paragraph()
        p_ep.space_after = Pt(3)
        rb = p_ep.add_run()
        rb.text = "• " + bold_ep
        rb.font.name = FONT_MAIN
        rb.font.size = Pt(10)
        rb.font.bold = True
        rb.font.color.rgb = TEXT_WHITE
        rt = p_ep.add_run()
        rt.text = url_ep
        rt.font.name = FONT_MAIN
        rt.font.size = Pt(10)
        rt.font.color.rgb = SKY_BLUE

    add_footer(slide16, 16, 16, dark_theme=True)

    # Save presentation
    output_path = os.path.join(os.getcwd(), "Hospital_Management_System_Presentation.pptx")
    prs.save(output_path)
    print(f"Presentation successfully created at: {output_path}")

if __name__ == "__main__":
    create_deck()
