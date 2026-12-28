const customerLinks = [
  { label: 'Loyal Customers', path: '/loyal', icon: 'fa-crown' },
  { label: 'Routine Customers', path: '/routine', icon: 'fa-repeat' },
  { label: 'Cash Customers', path: '/cash', icon: 'fa-money-bill-wave' },
]

function Customers({ onNavigate }) {
  return (
    <>
      <span className="hero-subtitle">OUR VALUED CLIENTS</span>
      <h1>
        BUILT ON
        <br />
        TRUST
      </h1>
      <p>
        Every customer is part of the Imperial Leather story. Keep their
        details, preferences, and purchase history close at hand so every
        relationship grows stronger with each visit.
      </p>
      <div className="hero-actions hero-actions--three">
        {customerLinks.map((link) => (
          <a
            key={link.path}
            href={link.path}
            className="hero-action"
            onClick={(event) => onNavigate(event, link.path)}
          >
            <i className={`fa-solid ${link.icon}`} aria-hidden="true"></i>
            <span>{link.label}</span>
          </a>
        ))}
      </div>
    </>
  )
}

export default Customers
