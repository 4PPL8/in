import { Link } from 'react-router-dom';

const Orders = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold mb-4">My Orders</h1>
        <p className="text-gray-700">This is a placeholder page. Order history will appear here once connected to a backend.</p>
        <div className="mt-4">
          <Link to="/products" className="text-neon-accent hover:underline">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
};

export default Orders;
