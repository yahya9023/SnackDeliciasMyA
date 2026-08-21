type CardProps = {
  label: string;
  title: string;
  description: string;
};

export function Card({ label, title, description }: CardProps) {
  return (
    <article className="design-card p-6">
      <span className="text-sm font-bold text-secondary">{label}</span>
      <h3 className="mt-12 text-xl font-bold">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
    </article>
  );
}