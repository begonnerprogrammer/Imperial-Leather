import CustomerCategory from '../components/CustomerCategory'

function Loyal(props) {
  return (
    <CustomerCategory
      {...props}
      category="loyal"
      subtitle="CUSTOMERS · LOYAL"
    />
  )
}

export default Loyal
