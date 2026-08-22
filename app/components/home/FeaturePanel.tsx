import { Button } from "../ui/Button";
import { ImagePlaceholder } from "./ImagePlaceholder";

type FeaturePanelProps = {
  id: string;
  kicker: string;
  title: string;
  description: string;
  action: string;
  placeholder: string;
  variant: "moroccan" | "fast";
  stamp?: string;
  tags?: readonly string[];
  imageUrl?: string | null;
};

export function FeaturePanel({ id, kicker, title, description, action, placeholder, variant, stamp, tags, imageUrl }: FeaturePanelProps) {
  return (
    <section className={`feature-panel feature-panel--${variant}`} id={id}>
      <div className="feature-panel__copy">
        <p className="eyebrow">{kicker}</p>
        <h2>{title}</h2>
        <p className="feature-panel__description">{description}</p>
        {tags ? <div className="feature-panel__tags">{tags.map((tag) => <span key={tag}>{tag}</span>)}</div> : null}
        <Button href="#menu" variant={variant === "moroccan" ? "primary" : "secondary"}>{action}</Button>
      </div>
      <div className="feature-panel__visual">
        <ImagePlaceholder imageUrl={imageUrl} label={placeholder} tone={variant === "moroccan" ? "terracotta" : "charcoal"} />
        {stamp ? <span className="feature-panel__stamp">{stamp}</span> : null}
      </div>
    </section>
  );
}
