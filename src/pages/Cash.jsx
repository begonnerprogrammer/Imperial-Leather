import CustomerCategory from '../components/CustomerCategory'

function Cash(props) {
  return (
    <CustomerCategory
      {...props}
      category="cash"
      subtitle="CUSTOMERS · CASH"
    />
  )
}

export default Cash
