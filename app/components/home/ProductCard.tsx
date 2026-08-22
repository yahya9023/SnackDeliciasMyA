import { ImagePlaceholder } from "./ImagePlaceholder";

type ProductCardProps = {
  label: string;
  title: string;
  description: string;
  category: string;
  placeholder: string;
  action: string;
  imageUrl?: string;
};

export function ProductCard({ label, title, description, category, placeholder, action, imageUrl }: ProductCardProps) {
  return (
    <article className="product-card">
      <ImagePlaceholder className="product-card__image" imageUrl={imageUrl} label={placeholder} tone="saffron" />
      <div className="product-card__body">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">{category}</span>
          <span className="product-card__number">{label}</span>
        </div>
        <h3>{title}</h3>
        <p>{description}</p>
        <a className="text-link" href="#menu">{action}<span aria-hidden="true"> ↗</span></a>
      </div>
    </article>
  );
}
