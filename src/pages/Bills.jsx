function Bills({ onNavigate }) {
  return (
    <>
      <span className="hero-subtitle">CLEAR AND ORGANISED</span>
      <h1>
        EVERY PAYMENT
        <br />
        IN FOCUS
      </h1>
      <p>
        Keep invoices, balances, and payment records in one place. Stay
        organised and make every transaction clear, accurate, and easy to
        trace.
      </p>
      <a
        href="/rate-lists"
        className="hero-btn"
        onClick={(event) => onNavigate(event, '/rate-lists')}
      >
        VIEW RATE LISTS
        <i className="fa-solid fa-arrow-right"></i>
      </a>
    </>
  )
}

export default Bills
