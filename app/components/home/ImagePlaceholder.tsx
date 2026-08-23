type ImagePlaceholderProps = {
  label: string;
  tone?: string;
  className?: string;
  imageUrl?: string | null;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  width?: number | string;
  height?: number | string;
  decoding?: "async" | "auto" | "sync";
};

export function ImagePlaceholder({
  label,
  tone = "terracotta",
  className = "",
  imageUrl,
  loading = "lazy",
  fetchPriority = "auto",
  width = 1200,
  height = 900,
  decoding = "async",
}: ImagePlaceholderProps) {
  if (imageUrl) {
    return (
      <img
        alt={label}
        className={`image-placeholder ${className}`}
        decoding={decoding}
        fetchPriority={fetchPriority}
        height={height}
        loading={loading}
        src={imageUrl}
        width={width}
      />
    );
  }

  return (
    <div className={`image-placeholder image-placeholder--${tone} ${className}`} role="img" aria-label={label}>
      <span className="image-placeholder__caption">{label}</span>
      <span className="image-placeholder__mark" aria-hidden="true">M</span>
    </div>
  );
}
