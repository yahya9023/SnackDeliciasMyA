type ImagePlaceholderProps = {
  label: string;
  tone?: string;
  className?: string;
};

export function ImagePlaceholder({ label, tone = "terracotta", className = "" }: ImagePlaceholderProps) {
  return (
    <div className={`image-placeholder image-placeholder--${tone} ${className}`} role="img" aria-label={label}>
      <span className="image-placeholder__caption">{label}</span>
      <span className="image-placeholder__mark" aria-hidden="true">M</span>
    </div>
  );
}
