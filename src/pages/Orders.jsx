function Orders({ onNavigate }) {
  return (
    <>
      <span className="hero-subtitle">FROM ORDER TO DELIVERY</span>
      <h1>
        CRAFTED TO
        <br />
        ORDER
      </h1>
      <p>
        Follow every order from first request to final handover. Track
        progress, due dates, and details with clarity so each piece reaches
        its owner right on time.
      </p>
      <a
        href="/bills"
        className="hero-btn"
        onClick={(event) => onNavigate(event, '/bills')}
      >
        VIEW BILLS
        <i className="fa-solid fa-arrow-right"></i>
      </a>
    </>
  )
}

export default Orders
