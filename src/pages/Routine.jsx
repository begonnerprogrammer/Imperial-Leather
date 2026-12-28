import CustomerCategory from '../components/CustomerCategory'

function Routine(props) {
  return (
    <CustomerCategory
      {...props}
      category="routine"
      subtitle="CUSTOMERS · ROUTINE"
    />
  )
}

export default Routine
