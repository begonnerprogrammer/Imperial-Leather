const quickLinks = [
  { label: 'Customers', path: '/customers', icon: 'fa-users' },
  { label: 'Orders', path: '/orders', icon: 'fa-box-open' },
  { label: 'Bills', path: '/bills', icon: 'fa-file-invoice-dollar' },
  { label: 'Rate Lists', path: '/rate-lists', icon: 'fa-tags' },
]

function Home({ onNavigate }) {
  return (
    <>
      <span className="hero-subtitle">Welcome to Imperial Leather</span>
      <h1>
        WE DEAL WITH
        <br />
        ALL KINDS OF LEATHER
      </h1>
      
      <div className="hero-actions">
        {quickLinks.map((link) => (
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

export default Home
