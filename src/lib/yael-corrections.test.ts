import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { GENERAL_DISABILITY_BENEFITS, isGeneralDisabilitySource } from "./general-disability-benefits";
import { customerLetters } from "./customer-letters";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("story paragraph", () => {
  const about = read("../app/(site)/about/page.tsx");

  it("uses Yael's wording and the corrected duplicate", () => {
    const flat = about.replace(/\s+/g, " ");
    assert.match(flat, /מאחורי כל תיק עומד: פיקוח רפואי וצוות מקצועי מומחה\./);
    assert.doesNotMatch(flat, /פיקוח של צוות רפואי/);
    assert.match(flat, /הצוות שלנו מכיר ומנוסה בתהליכים, מכירים את הוועדות מבפנים/);
    assert.match(flat, /הסיוע שלנו הוא בתחומים: מס הכנסה, ביטוח לאומי וחברות הביטוח\./);
    assert.match(flat, /אנו לא גובים שקל עד שאתם מקבלים את התוצאה\./);
    assert.doesNotMatch(about, /את את/);
    assert.doesNotMatch(about, /מלווים אישיים/);
  });
});

describe("pregnancy item", () => {
  it("is gone from the homepage chooser and the service page remains", () => {
    const specialties = read("../components/home/specialties.tsx");
    const quiz = read("../components/home/eligibility-quiz.tsx");
    const service = read("./content/local/services-areas.ts");
    assert.doesNotMatch(specialties, /name: "שמירת הריון"/);
    assert.doesNotMatch(specialties, /pregnancy-risk/);
    assert.doesNotMatch(quiz, /שמירת הריון/);
    assert.match(service, /name: "שמירת הריון"/);
    assert.match(service, /slug: "pregnancy-risk"/);
  });
});

describe("general disability benefits", () => {
  it("keeps the three approved labels in one row on the page and the opened form", () => {
    assert.deepEqual([...GENERAL_DISABILITY_BENEFITS], [
      "שכר טרחה בהצלחה בלבד",
      "פגישה אישית ודיסקרטית",
      "עשרות אלפי הצלחות",
    ]);
    assert.equal(isGeneralDisabilitySource("service-general-disability-hero"), true);
    assert.equal(isGeneralDisabilitySource("service-tax-exemption-hero"), false);
    const page = read("../app/(site)/services/[slug]/page.tsx");
    const modal = read("../components/shared/lead-modal.tsx");
    assert.match(page, /GENERAL_DISABILITY_BENEFITS/);
    assert.match(page, /grid-cols-3/);
    assert.match(modal, /isGeneralDisabilitySource/);
    assert.match(modal, /grid-cols-3/);
  });
});

describe("customer letters", () => {
  it("keeps the legacy gallery and appends the later letters", () => {
    assert.equal(customerLetters.length, 20);
    assert.deepEqual(
      customerLetters.slice(0, 17).map((letter) => letter.src),
      [
        "/images/customers/01-screen-110624.png",
        "/images/customers/02-screen-110604.png",
        "/images/customers/03-screen-110647.png",
        "/images/customers/04-screen-110657.png",
        "/images/customers/05-thanks-11.png",
        "/images/customers/06-thanks-10.png",
        "/images/customers/07-thanks-7.png",
        "/images/customers/08-thanks-6.png",
        "/images/customers/09-thanks-5.png",
        "/images/customers/10-thanks-4.png",
        "/images/customers/11-thanks-3.png",
        "/images/customers/12-thanks-2.png",
        "/images/customers/13-thanks-1.png",
        "/images/customers/14-screen-111736.png",
        "/images/customers/15-thanks-blurred.png",
        "/images/customers/16-thanks-customer.png",
        "/images/customers/17-thanks-2026-06-15.jpeg",
      ],
    );
    const added = customerLetters.slice(17);
    assert.deepEqual(
      added.map((letter) => letter.src),
      [
        "/images/customers/18-thanks-handwritten.webp",
        "/images/customers/19-thanks-email.webp",
        "/images/customers/20-thanks-whatsapp.webp",
      ],
    );
    for (const letter of customerLetters) {
      assert.match(letter.src, /^\/images\/customers\//);
      assert.ok(letter.width > 0 && letter.height > 0);
    }
    for (const letter of added) {
      assert.match(letter.src, /\.webp$/);
      assert.match(letter.alt ?? "", /תודה/);
      assert.doesNotMatch(letter.alt ?? "", /@|\d{7,}/);
    }
  });

  it("states in the footer that the service is not legal", () => {
    const footer = read("../components/layout/footer.tsx");
    assert.match(footer, />השירות אינו משפטי</);
  });

  it("links the letters from the header, mobile menu, and homepage", () => {
    const header = read("../components/layout/header.tsx");
    const menu = read("../components/layout/mobile-menu.tsx");
    const home = read("../components/home/testimonials.tsx");
    const page = read("../app/(site)/customers/page.tsx");
    assert.match(header, /href: "\/customers", label: "לקוחות מרוצים"/);
    assert.match(menu, /href: "\/customers", label: "לקוחות מרוצים"/);
    assert.match(home, /href="\/customers"/);
    assert.match(page, /CustomerLetterGallery/);
  });

  it("does not explain where the letters came from", () => {
    const page = read("../app/(site)/customers/page.tsx");
    const gallery = read("../components/customers/letter-gallery.tsx");
    const visible = `${page}\n${gallery}`;
    for (const phrase of [
      "אתר הקודם",
      "מוצגים כאן כמו שהם",
      "גלריה שפורסמה",
      "כפי שפורסמו",
      "המכתבים האלה פורסמו",
    ]) {
      assert.equal(visible.includes(phrase), false, phrase);
    }
  });
});
