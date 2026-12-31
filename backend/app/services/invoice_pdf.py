from decimal import Decimal
from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.models.order import Order

# Luxury LeatherFlow print palette (dark charcoal + cognac accent on crisp ivory/white paper)
CHARCOAL = colors.HexColor("#14110F")
COGNAC = colors.HexColor("#B87A3D")
COGNAC_SOFT = colors.HexColor("#FBF5EE")
STONE = colors.HexColor("#5E564F")
RULE = colors.HexColor("#DFD3C5")


def build_commercial_invoice_pdf(order: Order) -> bytes:
    """Generate a customs-ready LeatherFlow Export Commercial Invoice PDF in memory."""
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"LeatherFlow Commercial Invoice {str(order.id)[:8].upper()}",
    )

    styles = getSampleStyleSheet()
    style_brand = ParagraphStyle(
        "LFBrand",
        parent=styles["Heading1"],
        fontName="Times-Bold",
        fontSize=22,
        leading=24,
        textColor=CHARCOAL,
    )
    style_doc_title = ParagraphStyle(
        "LFDocTitle",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=15,
        textColor=COGNAC,
        alignment=2,
    )
    style_meta = ParagraphStyle(
        "LFMeta",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=STONE,
    )
    style_meta_right = ParagraphStyle(
        "LFMetaRight",
        parent=style_meta,
        alignment=2,
    )
    style_section = ParagraphStyle(
        "LFSection",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=11,
        textColor=COGNAC,
        spaceAfter=3,
    )
    style_body = ParagraphStyle(
        "LFBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=CHARCOAL,
    )
    style_cell = ParagraphStyle(
        "LFCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.2,
        leading=11,
        textColor=CHARCOAL,
    )
    style_decl = ParagraphStyle(
        "LFDecl",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11.5,
        textColor=STONE,
    )

    short_id = str(order.id)[:8].upper()
    invoice_no = f"INV-{short_id}"
    issue_date = order.created_at.strftime("%Y-%m-%d") if order.created_at else "—"
    incoterm = "DDP" if order.order_type == "B2C" else "CIF"

    shipment = order.shipments[0] if order.shipments else None
    carrier = shipment.carrier if shipment else "DHL Express"
    tracking_no = shipment.tracking_number if (shipment and shipment.tracking_number) else "Pending assignment"

    # Determine Exporter / Shipper from first item's seller if present
    seller_company = "LeatherFlow Exports"
    seller_country = "IN"
    for item in order.items:
        prod = item.product
        if prod is not None and getattr(prod, "seller", None) is not None:
            seller_company = prod.seller.company_name or prod.seller.full_name or seller_company
            seller_country = (prod.seller.country_code or "IN").strip().upper()
            break

    buyer = order.buyer
    buyer_name = buyer.full_name if buyer else "International Buyer"
    buyer_company = buyer.company_name if (buyer and buyer.company_name) else ""
    buyer_email = buyer.email if buyer else ""
    dest_country = (order.destination_country or "").strip().upper()
    currency_code = (order.currency_code or "USD").strip().upper()

    elements = []

    # 1. Header Table
    header_table = Table(
        [
            [
                Paragraph("LEATHERFLOW", style_brand),
                Paragraph("COMMERCIAL INVOICE", style_doc_title),
            ],
            [
                Paragraph("Cross-Border Leather Goods Export Platform", style_meta),
                Paragraph(
                    f"<b>Invoice No:</b> {invoice_no}<br/>"
                    f"<b>Issue Date:</b> {issue_date}<br/>"
                    f"<b>Order Type:</b> {order.order_type} &nbsp;|&nbsp; <b>Incoterms:</b> {incoterm}",
                    style_meta_right,
                ),
            ],
        ],
        colWidths=[92 * mm, 86 * mm],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 1),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ]
        )
    )
    elements.append(header_table)
    elements.append(Spacer(1, 3 * mm))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=COGNAC))
    elements.append(Spacer(1, 5 * mm))

    # 2. Carrier & Consignment Strip
    ship_strip = Table(
        [
            [
                Paragraph(f"<b>CARRIER</b><br/>{carrier}", style_meta),
                Paragraph(f"<b>TRACKING NUMBER</b><br/>{tracking_no}", style_meta),
                Paragraph(f"<b>COUNTRY OF ORIGIN</b><br/>India ({seller_country})", style_meta),
                Paragraph(f"<b>DESTINATION</b><br/>{dest_country}", style_meta),
            ]
        ],
        colWidths=[45 * mm, 55 * mm, 44 * mm, 34 * mm],
    )
    ship_strip.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), COGNAC_SOFT),
                ("BOX", (0, 0), (-1, -1), 0.6, RULE),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, RULE),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(ship_strip)
    elements.append(Spacer(1, 6 * mm))

    # 3. Two-Column Trade Block (Exporter / Shipper & Importer / Consignee)
    exporter_html = (
        f"<b>{seller_company}</b><br/>"
        f"via LeatherFlow Exports<br/>"
        f"Kanpur / Calcutta Export Hub<br/>"
        f"India ({seller_country})"
    )
    consignee_lines = [f"<b>{buyer_name}</b>"]
    if buyer_company:
        consignee_lines.append(buyer_company)
    if buyer_email:
        consignee_lines.append(buyer_email)
    consignee_lines.append(f"Destination Country: {dest_country}")
    consignee_html = "<br/>".join(consignee_lines)

    parties_table = Table(
        [
            [
                Paragraph("EXPORTER / SHIPPER", style_section),
                Paragraph("IMPORTER / CONSIGNEE", style_section),
            ],
            [
                Paragraph(exporter_html, style_body),
                Paragraph(consignee_html, style_body),
            ],
        ],
        colWidths=[89 * mm, 89 * mm],
    )
    parties_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("BOX", (0, 0), (0, -1), 0.5, RULE),
                ("BOX", (1, 0), (1, -1), 0.5, RULE),
                ("LEFTPADDING", (0, 0), (-1, -1), 9),
                ("RIGHTPADDING", (0, 0), (-1, -1), 9),
                ("TOPPADDING", (0, 0), (-1, 0), 7),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 2),
                ("TOPPADDING", (0, 1), (-1, 1), 2),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 8),
            ]
        )
    )
    elements.append(parties_table)
    elements.append(Spacer(1, 7 * mm))

    # 4. Itemized Customs Table
    table_data = [
        [
            Paragraph("<b>SKU</b>", style_cell),
            Paragraph("<b>Product Description</b>", style_cell),
            Paragraph("<b>HS Code</b>", style_cell),
            Paragraph("<b>Qty</b>", style_cell),
            Paragraph("<b>Unit Wt (kg)</b>", style_cell),
            Paragraph("<b>Unit Price (USD)</b>", style_cell),
            Paragraph("<b>Line Total (USD)</b>", style_cell),
        ]
    ]

    for item in order.items:
        prod = item.product
        sku = prod.sku if prod else "—"
        name = prod.name if prod else "Leather Goods Item"
        hs = prod.hs_code if prod else "4202.91"
        unit_wt = Decimal(str(prod.weight_kg)) if prod else Decimal("0.000")
        unit_price = Decimal(str(item.unit_price_usd))
        line_total = Decimal(str(item.line_total_usd))
        table_data.append(
            [
                Paragraph(sku, style_cell),
                Paragraph(name, style_cell),
                Paragraph(hs, style_cell),
                str(item.quantity),
                f"{unit_wt:.3f}",
                f"${unit_price:,.2f}",
                f"${line_total:,.2f}",
            ]
        )

    items_table = Table(
        table_data,
        colWidths=[24 * mm, 52 * mm, 20 * mm, 14 * mm, 20 * mm, 24 * mm, 24 * mm],
        repeatRows=1,
    )
    items_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), CHARCOAL),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("ALIGN", (3, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, COGNAC_SOFT]),
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(items_table)
    elements.append(Spacer(1, 6 * mm))

    # 5. Landed Cost Summary Block (right-aligned)
    subtotal_usd = Decimal(str(order.subtotal_usd))
    freight_usd = Decimal(str(order.estimated_freight_usd))
    duty_usd = Decimal(str(order.estimated_duty_usd))
    total_landed_usd = Decimal(str(order.total_landed_cost_usd))
    fx_rate = Decimal(str(order.applied_fx_rate))
    total_buyer = Decimal(str(order.total_buyer_currency))

    summary_rows = [
        ["Product Subtotal (USD)", f"${subtotal_usd:,.2f}"],
        ["Estimated Freight (USD)", f"${freight_usd:,.2f}"],
        ["Estimated Customs Duty (USD)", f"${duty_usd:,.2f}"],
        ["Total Landed Cost (USD)", f"${total_landed_usd:,.2f}"],
        ["Applied FX Rate", f"1 USD = {fx_rate:.4f} {currency_code}"],
        [f"Total Payable ({currency_code})", f"{currency_code} {total_buyer:,.2f}"],
    ]

    summary_table = Table(summary_rows, colWidths=[60 * mm, 36 * mm])
    summary_table.setStyle(
        TableStyle(
            [
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("TEXTCOLOR", (0, 0), (-1, 2), STONE),
                ("FONTNAME", (0, 3), (-1, 3), "Helvetica-Bold"),
                ("LINEABOVE", (0, 3), (-1, 3), 0.7, COGNAC),
                ("BACKGROUND", (0, 5), (-1, 5), CHARCOAL),
                ("TEXTCOLOR", (0, 5), (-1, 5), colors.white),
                ("FONTNAME", (0, 5), (-1, 5), "Helvetica-Bold"),
                ("FONTSIZE", (0, 5), (-1, 5), 9.5),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("BOX", (0, 0), (-1, -1), 0.5, RULE),
            ]
        )
    )
    wrapper = Table([[Spacer(1, 1), summary_table]], colWidths=[82 * mm, 96 * mm])
    wrapper.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    elements.append(wrapper)
    elements.append(Spacer(1, 12 * mm))

    # 6. Formal Customs Declaration & Signature
    elements.append(HRFlowable(width="100%", thickness=0.6, color=RULE))
    elements.append(Spacer(1, 4 * mm))
    elements.append(Paragraph("CUSTOMS DECLARATION", style_section))
    elements.append(
        Paragraph(
            "We hereby declare that the information stated in this commercial invoice is true and correct, "
            "that the goods described herein are of <b>India</b> origin, and that the Harmonized System (HS) "
            "classifications and transaction values accurately reflect the commercial export sale.",
            style_decl,
        )
    )
    elements.append(Spacer(1, 12 * mm))
    sig_table = Table(
        [
            [
                Paragraph("Authorized Signatory", style_meta),
                Paragraph(f"LeatherFlow Export Operations &nbsp;·&nbsp; {invoice_no}", style_meta_right),
            ]
        ],
        colWidths=[89 * mm, 89 * mm],
    )
    sig_table.setStyle(
        TableStyle(
            [
                ("LINEABOVE", (0, 0), (0, 0), 0.6, CHARCOAL),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    elements.append(sig_table)

    doc.build(elements)
    return buf.getvalue()
