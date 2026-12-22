/*
  THE TaxSense AI PRODUCT FILM — 60 seconds, 1920x1080, scored.
  public/media/taxsense-film.mp4 with its poster. Made with the MNB film engine (the
  source lives in the mnb-cortex repo, ops/film/). Every product screen in the
  film carries an "Illustrative" tag, and the caption below says so too.
  No autoplay and preload="none": nothing downloads until someone presses play.
*/
export function ProductFilm() {
  return (
    <section id="film" aria-labelledby="film-heading" style={{ padding: "64px 20px" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <p style={{ fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 700, opacity: 0.65, textAlign: "center", margin: 0 }}>Watch</p>
        <h2 id="film-heading" style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15, textAlign: "center", margin: "10px 0 24px" }}>
          TaxSense AI in 60 seconds
        </h2>
        <div style={{ borderRadius: 20, overflow: "hidden", background: "rgb(0 0 0)", boxShadow: "0 30px 80px rgba(0, 0, 0, 0.25)", aspectRatio: "16 / 9" }}>
          <video
            src="/media/taxsense-film.mp4"
            poster="/media/taxsense-film-poster.jpg"
            controls
            preload="none"
            playsInline
            aria-label="TaxSense AI product film"
            style={{ display: "block", width: "100%", height: "100%" }}
          />
        </div>
        <p style={{ textAlign: "center", fontSize: 12, opacity: 0.6, marginTop: 12 }}>Product screens in the film are illustrative.</p>
      </div>
    </section>
  );
}
