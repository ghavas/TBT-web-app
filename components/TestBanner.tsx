// Shown on every page of a test event. Only admins can reach those pages.
export default function TestBanner({ on, pay }: { on: number | undefined; pay?: boolean }) {
  if (!on) return null;
  return (
    <div className="test-banner" role="note">
      <strong>Test event.</strong> Only admins can see this.{pay ? " Don't send any money. To finish the test, mark the entry paid in Admin." : ""}
    </div>
  );
}
