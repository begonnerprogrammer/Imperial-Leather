function RateLists({ onNavigate }) {
  return (
    <>
      <span className="hero-subtitle">FAIR AND CONSISTENT PRICING</span>
      <h1>
        PRICING MADE
        <br />
        SIMPLE
      </h1>
      <p>
        Keep product and service rates clear and current. Update prices with
        confidence whenever collections, materials, or costs change.
      </p>
      <a
        href="/"
        className="hero-btn"
        onClick={(event) => onNavigate(event, '/')}
      >
        BACK TO HOME
        <i className="fa-solid fa-arrow-right"></i>
      </a>
    </>
  )
}

export default RateLists
