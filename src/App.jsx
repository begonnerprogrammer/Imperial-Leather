import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import "./Header.css";

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
     <header className="imperial-header">
      <div className="header-container">

        {/* Brand Logo */}
        <a href="/" className="brand-logo">
          <div className="logo-icon">IL</div>
          <div className="brand-name">
            <h2>IMPERIAL</h2>
            <span>LEATHER</span>
          </div>
        </a>

        {/* Navigation */}
        <nav className="navigation">
          <a href="/" className="active">Home</a>
          <a href="/collection">Collection</a>
          <a href="/about">About Us</a>
          <a href="/shop">Shop</a>
          <a href="/contact">Contact</a>
        </nav>

        {/* Header Actions */}
        <div className="header-actions">
          <button className="search-btn" aria-label="Search">
            <i className="fa-solid fa-magnifying-glass"></i>
          </button>

          <button className="cart-btn" aria-label="Shopping cart">
            <i className="fa-solid fa-bag-shopping"></i>
            <span className="cart-count">0</span>
          </button>

          <button className="menu-btn" aria-label="Menu">
            <i className="fa-solid fa-bars"></i>
          </button>
        </div>

      </div>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-subtitle">
            CRAFTED FOR DISTINCTION
          </span>

          <h1>
            ELEGANCE IN
            <br />
            EVERY DETAIL
          </h1>

          <p>
            Discover timeless luxury and exceptional
            craftsmanship with Imperial Leather.
          </p>

          <a href="/collection" className="hero-btn">
            EXPLORE COLLECTION
            <i className="fa-solid fa-arrow-right"></i>
          </a>
        </div>
      </section>
    </header>
  

    </>
  )
}

export default App
