// The button on live score pages that leads to the live video.
export default function WatchVideo({ href }: { href: string }) {
  return <a className="btn" href={href}>▶ Watch live video</a>;
}
