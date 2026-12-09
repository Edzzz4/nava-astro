/* ─────────────────────────────────────────────────────────────
   Nava i18n — English.
   Typed as `Dictionary`: a missing or extra key fails the build.
   ───────────────────────────────────────────────────────────── */

import type { Dictionary } from './it';

export const en: Dictionary = {
  /* meta */
  site_name: 'Nava',
  meta_home_title: 'Nava — Books worth shelf space',
  meta_home_desc: 'Nava, an independent publisher. Curated ebooks in PDF and EPUB, ready to download.',
  meta_catalog_title: 'Catalog — Nava',
  meta_catalog_desc: 'The full Nava catalog: filter by category, search and sort every title.',
  meta_about_title: 'About — Nava',
  meta_posters_title: 'Posters — Nava',
  meta_posters_desc: 'Nava Editore posters: shapes, colours and architecture.',
  ps_kicker: 'Posters', ps_title: 'Posters', ps_lead: 'Shapes, colours and architecture. High-resolution digital files to print wherever you like, at the size you prefer.', ps_alt: 'Nava Editore poster:',
  ps_count_word: 'posters', ps_sets_h: 'Collections', ps_singles_h: 'Single posters', ps_back: 'All posters',
  ps_soon: 'Coming soon', ps_soon_note: 'The high-resolution file is in preparation: this poster is not on sale yet.',
  ps_set_soon_note: 'Some posters in this collection are not on sale yet.',
  ps_instead: 'instead of', ps_includes: 'Includes', ps_also_in: 'Also in',
  ps_kind_single: 'Digital poster', ps_kind_set: 'Digital poster collection',
  ps_spec_format: 'Format', ps_format_value: 'JPG file + PDF print guide',
  ps_spec_res: 'Resolution', ps_spec_ratio: 'Aspect ratio', ps_spec_print: 'Print',
  ps_print_value: 'sharp up to 16 × 24 in (40 × 60 cm), good up to 24 × 36 in (60 × 90 cm)',
  ps_spec_color: 'Colour', ps_spec_license: 'Licence', ps_license_value: 'personal use',
  ps_spec_count: 'Posters', ps_spec_delivery: 'Delivery', ps_delivery_value: 'instant download',
  ps_delivery: 'Right after payment you will receive an email with the link to download the high-resolution files and the print guide. Printing and frame are not included.',
  ps_uk_note: 'In the United Kingdom? Direct sales are not available there yet.',
  ps_license_note: 'Personal-use licence: you may print the poster for your home or give a print as a gift. You may not resell the file or the prints, or use them commercially.',
  ps_desc_single: 'a high-resolution digital file to print, with a print guide.',
  pc_sub: 'Shapes, colours and architecture: high-resolution files to print.', pc_viewall: 'See all posters', pc_label: 'Featured posters', pc_prev: 'Previous posters', pc_next: 'Next posters',
  meta_about_desc: 'The story of Nava, an independent publisher: mission and values.',
  meta_contact_title: 'Contact — Nava',
  meta_contact_desc: 'Contact Nava for press, foreign rights and manuscript submissions.',
  meta_book_desc_prefix: 'by',

  /* a11y */
  skip_to_content: 'Skip to content',
  aria_main_nav: 'Main',
  aria_lang_switch: 'Language',
  aria_menu: 'Menu',
  aria_footer_nav: 'Footer',
  aria_cover_prefix: 'Cover of',
  aria_breadcrumb: 'Breadcrumb',

  /* nav + footer */
  nav_home: 'Home', nav_catalog: 'Catalog', nav_about: 'About', nav_posters: 'Posters', nav_contact: 'Contact',
  foot_tag: 'Books worth shelf space. Independent publisher.',
  foot_catalog: 'Catalog', foot_about: 'About', foot_posters: 'Posters', foot_contact: 'Contact',
  foot_privacy: 'Privacy', foot_cookies: 'Cookie Policy', foot_terms: 'Terms of sale',
  foot_withdrawal: 'Right of withdrawal', foot_shipping: 'Digital delivery',
  foot_rights: 'All rights reserved.',
  foot_vat: 'VAT (BTW) no.', foot_kvk: 'Chamber of Commerce (KvK) no.',

  /* shared buy buttons */
  buy_now: 'Buy now', buy_amazon: 'Buy on Amazon',
  fmt_Paperback: 'Paperback', fmt_Hardcover: 'Hardcover',

  /* home */
  hero_kicker: 'Independent publisher · since 2019',
  hero_line1: 'Books worth', hero_line2: 'shelf space.',
  hero_sub: 'A catalog curated book by book. Ebooks in PDF and EPUB: download them right away and read them anywhere.',
  hero_cta1: 'Explore catalog', hero_cta2: 'New releases',
  cat_title: 'Category index', cat_sub: 'Our books, by subject.',
  cat_count_word: 'titles',
  feat_title: 'New releases', feat_sub: 'Our latest books.',
  feat_viewall: 'See the full catalog',
  shelf_title: 'The shelf', shelf_sub: 'The whole catalog, spine by spine. Pull one out.',
  why_title: 'Why Nava',
  why1_h: 'Curated catalog', why1_p: "Few titles, each chosen one by one. No filler: if it's in the catalog, it earns its shelf.",
  why2_h: 'Independent', why2_p: 'No conglomerate behind us. We decide what to publish based on the books, not the trends.',
  why3_h: 'Yours right away', why3_p: 'DRM-free PDF and EPUB, ready to download as soon as you pay, for computer, tablet and e-reader.',
  nl_title: 'Stay on the shelf.', nl_sub: 'One email a month: new releases and new editions, no noise.',
  nl_label: 'Email address', nl_ph: 'Your email', nl_btn: 'Subscribe',

  /* catalog */
  catpg_title: 'Catalog', catpg_sub: 'Every Nava title, in one place.',
  cat_other: 'Other categories', cat_all_titles: 'All titles in this series',
  filter_title: 'Categories', filter_all: 'All categories',
  search_label: 'Search the catalog', search_ph: 'Search title or author…',
  sort_label: 'Sort', sort_newest: 'Newest', sort_price_asc: 'Price: low to high',
  sort_price_desc: 'Price: high to low', sort_az: 'A → Z',
  results_word: 'titles', empty_msg: 'No titles found, for now.',

  /* book */
  bk_back: 'Back to catalog', bk_genre: 'Genre', bk_author_label: 'Author',
  bk_pages: 'Pages', bk_isbn: 'ISBN', bk_format: 'Format', bk_year: 'Year',
  bk_dimensions: 'Dimensions', bk_technique: 'Technique', bk_edition: 'Edition',
  bk_preview_title: 'Read a preview',
  bk_preview_msg: 'Sample pages coming soon — a preview of the book will be embedded here.',
  bk_about_author: 'About the author', bk_related: 'Related books',

  /* about */
  ab_kicker: 'About', ab_title: 'A small publisher, on purpose.',
  ab_lead: 'Nava was founded in 2019 by two stubborn readers convinced that a book should earn the space it takes up.',
  ab_story_h: 'Our story',
  ab_story_p1: 'We started in a room with two desks and a pile of manuscripts no one else wanted. We were looking for books that felt necessary, not just sellable — and we wanted them done well: clear, precise, made to be used.',
  ab_story_p2: "Today we publish a few dozen titles a year across nine series. We still read every manuscript to the end, and still say no almost every time. That's how the catalog stays curated.",
  ab_mission_h: 'Our mission',
  ab_mission_p: 'Publish less, but better. Practical, clear books with every fact in its place.',
  ab_team_h: 'The people', ab_team_sub: 'Two partners, no marketing department.',
  ab_team_photo_ph: 'Duo photo coming soon',
  ed_name: 'Edoardo', ed_role: 'Co-founder · Editorial',
  ed_bio: 'Chooses the titles, works with the authors, and reads too late at night. Before Nava he spent ten years in trade publishing.',
  lu_name: 'Luca', lu_role: 'Co-founder · Production & design',
  lu_bio: '[TODO: real role and background]',
  ab_values_h: 'What we hold to',
  v1_h: "Curate, don't accumulate", v1_p: 'Better ten right books than a hundred random ones.',
  v2_h: 'Independence', v2_p: 'No shareholders to answer to but our readers.',
  v3_h: 'Checked facts', v3_p: 'Temperatures, doses and safety notes checked against official sources.',

  /* contact */
  ct_kicker: 'Contact', ct_title: 'Get in touch.',
  ct_lead: "For press, foreign rights, or to pitch us a manuscript: we're here.",
  ct_form_h: 'Send us a message',
  ct_name: 'Name', ct_email: 'Email', ct_message: 'Message',
  ct_name_ph: 'Your name', ct_email_ph: 'Your email', ct_msg_ph: 'How can we help?',
  ct_send: 'Send message', ct_success: "Thanks — we'll be in touch soon.",
  ct_error: 'Please check the highlighted fields and try again.',
  ct_direct_h: 'Direct',
  ct_press_h: 'Press', ct_press: 'stampa@navaeditore.com',
  ct_rights_h: 'Foreign rights', ct_rights: 'diritti@navaeditore.com',
  ct_subs_h: 'Manuscripts', ct_subs: 'manoscritti@navaeditore.com',
  ct_social_h: 'Social',

  /* legal */
  legal_updated: 'Last updated',
  legal_en_note: 'This page is currently available in Italian only.',

  /* ebook sales: product page */
  bk_series: 'Series', bk_lang: 'Language', bk_lang_value: 'English',
  bk_pages_pdf: 'Pages (PDF)', bk_format_value: 'Ebook: PDF + EPUB',
  bk_other_edition: 'Also available in Italian:',
  bk_currency: 'Currency',
  price_incl_tax: 'VAT included',
  price_excl_tax: 'Plus applicable tax, calculated at checkout',
  bk_delivery: 'Right after payment you get an email with the link to download the PDF and the EPUB.',
  bk_noscript: 'JavaScript must be enabled in your browser to buy.',
  bk_uk_note: 'In the UK? Direct sales aren\'t available there yet: you can find the ebook on Amazon.',
  buy_loading: 'Opening checkout…',
  buy_error: "We couldn't open checkout. Please try again shortly or write to info@navaeditore.com.",
  card_details: 'See the book',

  /* ebook sales: thank-you page */
  ty_meta_title: 'Thank you — Nava', ty_title: 'Thank you for your purchase.',
  ty_msg: 'We have emailed you the link to download the book as PDF and EPUB. The link is valid for 72 hours and allows 5 downloads of each file.',
  ty_help: "Can't find the email after a few minutes? Check your spam folder or write to info@navaeditore.com with the address you used to pay.",

  /* ebook sales: download page */
  dl_meta_title: 'Download your files — Nava', dl_title: 'Download your files',
  dl_loading: 'Checking your link…',
  dl_expires: 'The link expires on', dl_remaining: 'downloads left',
  dl_pdf: 'Download the PDF', dl_epub: 'Download the EPUB',
  dl_pdf_note: 'For computers and tablets, or to print.',
  dl_epub_note: 'For e-readers and reading apps.',
  dl_btn: 'Download', dl_jpg_note: 'JPG 3000 × 4500 px, 300 dpi, sRGB.', dl_guide_note: 'Sizes, paper and printing tips.',
  dl_err_invalid: 'This link is not valid. Check that you copied all of it from the email.',
  dl_err_expired: 'This link has expired: it is valid for 72 hours after purchase. Write to info@navaeditore.com and we will send you a new one.',
  dl_err_limit: 'You have reached the limit of 5 downloads for this file. Write to info@navaeditore.com if you need it again.',
  dl_err_generic: 'Something went wrong. Please try again shortly or write to info@navaeditore.com.',

  /* 404 */
  nf_title: 'Page not found.',
  nf_msg: "The page you were after isn't (any longer) on the shelf.",
  nf_home: 'Back home', nf_catalog: 'Go to the catalog',
};
