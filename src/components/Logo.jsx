export function Logo({ inverse = false }) {
  return (
    <span className={`kintra-logo${inverse ? ' kintra-logo--inverse' : ''}`}>
      <span className="kintra-logo__mark" aria-hidden="true">
        K
      </span>
      <span>Kintra</span>
    </span>
  );
}
