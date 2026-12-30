import { PRO_SHOP_FACEBOOK, PRO_SHOP_HOURS, PRO_SHOP_LOCATIONS, PRO_SHOP_PHONE, PRO_SHOP_RANGE } from "@/lib/proShop";

// Home page card for Kurt's Pro Shop: today and the days ahead, by location. Past days drop off on their own.
export default function ProShopHours({ today }: { today: string }) {
  const days = PRO_SHOP_HOURS.filter(([d]) => d >= today);
  const label = (d: string) =>
    new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <section className="card proshop" id="pro-shop" aria-labelledby="proshop-h">
      <h2 id="proshop-h">Kurt&apos;s Pro Shop</h2>
      <p>Pro shop service at <strong>Hudson Lanes</strong>, <strong>Hanover Lanes</strong> and <strong>Boonton Lanes</strong>.</p>
      <p className="ps-contact">
        <a className="btn ghost" href={`tel:+1${PRO_SHOP_PHONE.replace(/-/g, "")}`}>Call Kurt: {PRO_SHOP_PHONE}</a>
        <a className="btn ghost" href={PRO_SHOP_FACEBOOK} target="_blank" rel="noopener noreferrer">Kurt&apos;s Pro Shop on Facebook</a>
      </p>
      {days.length ? (
        <>
          <p className="meta">Hours for {PRO_SHOP_RANGE}. Hours can change, and the shop posts any changes on its Facebook page.</p>
          <div className="ps-scroll">
            <table className="ps-table">
              <thead>
                <tr><th scope="col">Day</th>{PRO_SHOP_LOCATIONS.map((l) => <th scope="col" key={l}>{l.replace(" Lanes", "")}</th>)}</tr>
              </thead>
              <tbody>
                {days.map(([d, ...h]) => {
                  const allClosed = h.every((x) => !x);
                  return (
                    <tr key={d} className={`${d === today ? "today" : ""} ${new Date(d + "T12:00:00Z").getUTCDay() === 0 ? "wk" : ""}`}>
                      <th scope="row">{label(d)}{d === today && <span className="badge live" style={{ marginLeft: ".35rem" }}>Today</span>}</th>
                      {allClosed ? (
                        <td colSpan={3} className="closed">Closed at all three{d.endsWith("12-31") || d.endsWith("01-01") ? " (Happy New Year)" : ""}</td>
                      ) : (
                        h.map((x, i) => <td key={i} className={x ? "" : "closed"}>{x ?? "Closed"}</td>)
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="meta">New hours will be posted here soon. The shop posts its hours on its Facebook page.</p>
      )}
    </section>
  );
}
