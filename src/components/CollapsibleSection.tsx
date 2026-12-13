import { useId, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type CollapsibleSectionProps = {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
};

export function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section className={`accordion${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{title}</span>
        <Icon name="chevron" className="chevron" />
      </button>
      {open && (
        <div className="accordion-body" id={contentId}>
          {children}
        </div>
      )}
    </section>
  );
}
