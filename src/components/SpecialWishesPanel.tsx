import { useState } from "react";
import type { PointerEvent } from "react";
import { CONFIG } from "../config";

export default function SpecialWishesPanel() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const items = CONFIG.newYear.specialWishes;

  if (!items.length) return null;

  const onPointerMove = (e: PointerEvent<HTMLLIElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty("--mx", `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty("--my", `${y.toFixed(1)}%`);
  };

  return (
    <aside className="special-panel" aria-label={CONFIG.newYear.specialTitle}>
      <div className="panel-border" />

      <div className="special-panel__content">
        <div className="special-panel__head">
          <span className="msg-terminal__rule" aria-hidden="true" />
          <h2>{CONFIG.newYear.specialTitle}</h2>
          <span className="msg-terminal__rule" aria-hidden="true" />
        </div>

        <ul className="special-panel__list">
          {items.map((item, index) => (
            <li
              key={`${item.handle}-${index}`}
              className={`special-card special-card--${item.accent}`}
              data-active={activeIndex === index}
              style={{ animationDelay: `${250 + index * 350}ms` }}
              onPointerMove={onPointerMove}
              onClick={() =>
                setActiveIndex((prev) => (prev === index ? null : index))
              }
            >
              <span className="special-card__handle">{item.handle}</span>
              <p className="special-card__text">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel-corner corner-tl" />
      <div className="panel-corner corner-tr" />
      <div className="panel-corner corner-bl" />
      <div className="panel-corner corner-br" />
    </aside>
  );
}
