import { ImagePlaceholder } from "./ImagePlaceholder";

type ProductCardProps = {
  label: string;
  title: string;
  description: string;
  category: string;
  placeholder: string;
  action: string;
  actionHref?: string;
  imageUrl?: string;
};

export function ProductCard({ label, title, description, category, placeholder, action, actionHref = "#menu", imageUrl }: ProductCardProps) {
  return (
    <article className="product-card">
      <ImagePlaceholder className="product-card__image" decoding="async" fetchPriority="low" height={700} imageUrl={imageUrl} label={placeholder} loading="lazy" tone="saffron" width={900} />
      <div className="product-card__body">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">{category}</span>
          <span className="product-card__number">{label}</span>
        </div>
        <h3>{title}</h3>
        <p>{description}</p>
        <a className="text-link" href={actionHref}>{action}<span aria-hidden="true"> ↗</span></a>
      </div>
    </article>
  );
}
