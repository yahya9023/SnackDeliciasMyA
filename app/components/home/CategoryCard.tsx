import { ImagePlaceholder } from "./ImagePlaceholder";

type CategoryCardProps = {
  label: string;
  title: string;
  description: string;
  tone: string;
};

export function CategoryCard({ label, title, description, tone }: CategoryCardProps) {
  return (
    <a className="category-card group" href="#menu">
      <ImagePlaceholder className="category-card__image" label={title} tone={tone} />
      <div className="category-card__body">
        <span className="category-card__number">{label}</span>
        <h3>{title}</h3>
        <p>{description}</p>
        <span className="category-card__arrow" aria-hidden="true">↗</span>
      </div>
    </a>
  );
}
