import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Vehicles from './pages/Vehicles';
import VehicleForm from './pages/VehicleForm';
import Drivers from './pages/Drivers';
import DriverForm from './pages/DriverForm';
import Contracts from './pages/Contracts';
import ContractForm from './pages/ContractForm';
import Payments from './pages/Payments';
import Subscription from './pages/Subscription';

function Layout({ children }) {
  return (
    <div className="flex">
      <Navbar />
      <main className="flex-1 p-8 max-w-6xl">{children}</main>
    </div>
  );
}

function Private({ children }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Private><Dashboard /></Private>} />
      <Route path="/veiculos" element={<Private><Vehicles /></Private>} />
      <Route path="/veiculos/novo" element={<Private><VehicleForm /></Private>} />
      <Route path="/motoristas" element={<Private><Drivers /></Private>} />
      <Route path="/motoristas/novo" element={<Private><DriverForm /></Private>} />
      <Route path="/contratos" element={<Private><Contracts /></Private>} />
      <Route path="/contratos/novo" element={<Private><ContractForm /></Private>} />
      <Route path="/pagamentos" element={<Private><Payments /></Private>} />
      <Route path="/assinatura" element={<Private><Subscription /></Private>} />
    </Routes>
  );
}
