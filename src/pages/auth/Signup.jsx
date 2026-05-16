import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { Mail, Lock, User, Building2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import './Login.css'; // Reuse common login styles
import logo from '../../assets/zirak-logo.png';

const Signup = () => {
    const { register } = useContext(AuthContext);
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        companyName: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (formData.password !== formData.confirmPassword) {
            return toast.error('Passwords do not match');
        }

        try {
            setLoading(true);
            await register({
                name: formData.name,
                email: formData.email,
                password: formData.password,
                company_name: formData.companyName
            });
            toast.success('Account created successfully!');
            navigate('/company/dashboard');
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-wrapper">
                {/* LEFT SIDE – SIGNUP */}
                <div className="login-card">
                    <div className="login-header">
                        <img src={logo} alt="ZirakBook Logo" className="login-logo-img" style={{ maxWidth: '200px', marginBottom: '1rem' }} />
                        <h2 className="logo-text">Create <span className="accent">Account</span></h2>
                        <p className="login-subtext">
                            Start managing your business today
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <div className="input-wrapper">
                                <User className="input-icon" size={18} />
                                <input
                                    type="text"
                                    name="name"
                                    className="form-input"
                                    placeholder="John Doe"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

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
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Company Name</label>
                            <div className="input-wrapper">
                                <Building2 className="input-icon" size={18} />
                                <input
                                    type="text"
                                    name="companyName"
                                    className="form-input"
                                    placeholder="Your Business Name"
                                    value={formData.companyName}
                                    onChange={handleChange}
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
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Confirm Password</label>
                            <div className="input-wrapper">
                                <Lock className="input-icon" size={18} />
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <button type="submit" className="login-btn" disabled={loading}>
                            {loading ? 'Creating Account...' : 'Sign Up'}
                            {!loading && <ArrowRight size={18} />}
                        </button>

                        <div className="login-footer-text" style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.9rem', color: '#64748b' }}>
                            Already have an account? <Link to="/login" style={{ color: '#8ce043', fontWeight: '600', textDecoration: 'none' }}>Sign In</Link>
                        </div>
                    </form>
                </div>

                {/* RIGHT SIDE – BRANDING */}
                <div className="brand-card">
                    <img
                        src="https://i.ibb.co/PvMV0BpB/image.png"
                        alt="Accounting"
                        className="brand-image"
                        style={{ maxWidth: '250px' }}
                    />
                    <h2 className="mt-4">Scale Your Business</h2>
                    <p>Join thousands of businesses managing their accounts effortlessly with ZirakBook.</p>
                </div>
            </div>
        </div>
    );
};

export default Signup;
