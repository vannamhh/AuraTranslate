use super::quotes::curl_double_quotes;
use super::text_export::{LoadedText, TextItem, heading_of};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CopyText {
    pub text: String,
    pub images_without_link: i64,
}

/// Plain body of the loaded Chapters for the clipboard: paragraphs as in the `.txt` export, an
/// image with a link as `[Ảnh: alt] URL` before its caption, an image without one as its caption
/// only. No trailing newline.
pub fn render_copy(loaded: &LoadedText, curl_quotes: bool, headings: bool) -> CopyText {
    let mut sections = Vec::new();
    let mut images_without_link = 0_i64;
    for chapter in loaded.chapters.iter().filter(|c| !c.items.is_empty()) {
        let mut blocks = Vec::new();
        if !chapter.attribution.is_empty() {
            blocks.push(chapter.attribution.join("\n"));
        }
        if headings {
            blocks.push(heading_of(chapter));
        }
        for item in &chapter.items {
            match item {
                TextItem::Paragraph(text) if curl_quotes => {
                    blocks.push(curl_double_quotes(text).into_owned());
                }
                TextItem::Paragraph(text) => blocks.push(text.clone()),
                TextItem::Image(image) => {
                    let mut lines = Vec::new();
                    match image.image.source_url.as_deref() {
                        // aura-allow-text: file content the publisher reads, fixed by the export format, not UI text
                        Some(url) => lines.push(format!("[Ảnh: {}] {url}", image.alt)),
                        None => images_without_link += 1,
                    }
                    if !image.caption.is_empty() {
                        lines.push(image.caption.clone());
                    }
                    if !lines.is_empty() {
                        blocks.push(lines.join("\n"));
                    }
                }
            }
        }
        sections.push(blocks.join("\n\n"));
    }
    CopyText {
        text: sections.join("\n\n"),
        images_without_link,
    }
}
