import { SectionHeader } from "./premium/SectionHeader";
import { SectionBackdrop } from "./premium/SectionBackdrop";
import { usePremiumCopy } from "./premium/copy";
import { Meteors } from "./ui/meteors";

/**
 * The chalet panorama behind the intro: the owner's night version of photo
 * 39, so the meteors cross a real starry sky.
 */
export const INTRO_PANORAMA_PHOTO_ID = 80;

export function ChaletIntroSection() {
  const c = usePremiumCopy();

  return (
    <section id="chalet" className="premium-section intro-section">
      {/* Decorative: a faint panorama with meteors over its sky. */}
      <SectionBackdrop
        photoId={INTRO_PANORAMA_PHOTO_ID}
        className="intro-backdrop"
      >
        <div className="intro-backdrop__stars" aria-hidden="true" />
        <div className="intro-backdrop__meteors">
          <Meteors number={6} minDuration={5} maxDuration={12} />
        </div>
      </SectionBackdrop>
      <div className="container intro-content">
        <SectionHeader
          lines={c.intro}
          lineShadow="oklch(0.85 0.06 74 / 0.55)"
          className="intro-header"
        />
        <dl className="intro-facts">
          {c.facts.map(([title, text], i) => (
            <div key={title} className="intro-fact">
              <div className="intro-fact__header">
                <span className="intro-fact__index">0{i + 1}</span>
                <span className="intro-fact__label">{c.factLabels[i]}</span>
              </div>
              <dt>{title}</dt>
              <span className="intro-fact__divider" aria-hidden="true" />
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
