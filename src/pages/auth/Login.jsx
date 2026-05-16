import React, { useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import './Login.css';
import logo from '../../assets/zirak-logo.png';

const Login = () => {
    const navigate = useNavigate();
    const { login } = useContext(AuthContext);
    const [loading] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await login(formData.email, formData.password);
            toast.success('Login Successful!');

            const userData = response.user;
            console.log("Logged in user data:", userData);

            const role = userData.role?.toUpperCase().trim();
            console.log("Logged in user role (processed):", role);

            if (role === 'SUPERADMIN') {
                navigate('/superadmin/dashboard');
            } else {
                // Default to company dashboard for all other roles (Company Admin, Staff, etc.)
                navigate('/company/dashboard');
            }
        } catch (error) {
            console.error(error);
            const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Invalid email or password';
            toast.error(errorMessage);
        }
    };

    return (
        <div className="login-container">
            <div className="login-wrapper">

                {/* LEFT SIDE – LOGIN */}
                <div className="login-card">
                    <div className="login-header">
                        <img src={logo} alt="ZirakBook Logo" className="login-logo-img" style={{ maxWidth: '200px', marginBottom: '1rem' }} />
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1e293b', marginBottom: '0.5rem' }}>Dashboard Portal</h2>
                        <p className="login-subtext">
                            Select your portal to continue
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Email Address</label>
                            <div className="input-wrapper">
                                <Mail className="input-icon" size={18} />
                                <input
                                    type="email"
                                    name="email"
                                    className="form-input"
                                    placeholder="yours@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    onKeyDown={handleKeyDown}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <div className="input-wrapper">
                                <Lock className="input-icon" size={18} />
                                <input
                                    type="password"
                                    name="password"
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={handleChange}
                                    onKeyDown={handleKeyDown}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-footer">
                            <label className="remember">
                                <input type="checkbox" />
                                Remember me
                            </label>
                            <a href="#" className="forgot-password">Forgot Password?</a>
                        </div>
                        
                        <div className="login-divider">
                            <span>OR</span>
                        </div>
                        
                        <div className="dashboard-buttons-container">
                            <div className="dashboard-buttons-row">
                                <button 
                                    type="button" 
                                    className="login-btn secondary" 
                                    onClick={async () => {
                                        try {
                                            toast.loading('Accessing Company Portal...');
                                            await login('company@gmail.com', '123');
                                            toast.dismiss();
                                            toast.success('Welcome to Company Dashboard');
                                            navigate('/company/dashboard');
                                        } catch (e) {
                                            navigate('/company/dashboard');
                                        }
                                    }}
                                >
                                    Company Dashboard
                                </button>
                                <button 
                                    type="button" 
                                    className="login-btn secondary" 
                                    onClick={async () => {
                                        try {
                                            toast.loading('Accessing Admin Portal...');
                                            await login('admin@gmail.com', '123');
                                            toast.dismiss();
                                            toast.success('Welcome to SuperAdmin Dashboard');
                                            navigate('/superadmin/dashboard');
                                        } catch (e) {
                                            navigate('/superadmin/dashboard');
                                        }
                                    }}
                                >
                                    SuperAdmin Dashboard
                                </button>
                            </div>
                        </div>

                        <div className="login-footer-text" style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.9rem', color: '#64748b' }}>
                            Don't have an account? <Link to="/signup" style={{ color: '#8ce043', fontWeight: '600', textDecoration: 'none' }}>Create Account</Link>
                        </div>
                    </form>
                </div>

                {/* RIGHT SIDE – BRANDING */}
                <div className="brand-card">
                    <img
                        // src="https://zirak-book.netlify.app/assets/account-D0hzE4k5.jpg"
                        src="https://i.ibb.co/PvMV0BpB/image.png"
                        alt="Accounting"
                        className="brand-image"
                        style={{ maxWidth: '250px' }}
                    />
                    <h2 className="mt-4">Smart Accounting Solutions</h2>
                    <p>Track, manage, and grow your business with precision.</p>
                </div>
            </div>
        </div>
    );
};

export default Login;