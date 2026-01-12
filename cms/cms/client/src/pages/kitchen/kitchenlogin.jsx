import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import { RiLockPasswordFill, RiLockUnlockFill, RiFileList3Line, RiUser3Fill, RiKey2Fill } from 'react-icons/ri';
import { FaUtensils } from 'react-icons/fa';

const KitchenLogin = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [focused, setFocused] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const styles = {
        page: {
            display: 'flex',
            minHeight: '100vh',
            fontFamily: "'Poppins', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
            justifyContent: 'center',
            alignItems: 'center',
            backgroundImage: 'url("/coffee_bg.png")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed',
            padding: isMobile ? '20px' : '40px',
            position: 'relative',
            overflowX: 'hidden',
        },
        overlay: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at center, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.4) 100%)',
            zIndex: 0,
        },
        container: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            maxWidth: '450px',
            gap: '20px',
            zIndex: 1,
            padding: '20px 0',
            animation: 'slideUp 1s cubic-bezier(0.2, 0.8, 0.2, 1)',
        },
        heroSection: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '10px',
            padding: '20px',
            animation: 'float 4s ease-in-out infinite',
            width: '100%',
        },
        heroIcon: {
            fontSize: isMobile ? '65px' : '85px',
            color: '#d97706',
            background: 'rgba(255, 255, 255, 0.6)',
            padding: '25px',
            borderRadius: '50%',
            boxShadow: '0 15px 40px rgba(0,0,0,0.1)',
            backdropFilter: 'blur(10px)',
            border: '2px solid rgba(217, 119, 6, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '10px',
        },
        heroText: {
            color: '#3e2723',
            textShadow: 'none',
        },
        heroTitle: {
            fontSize: '32px',
            fontWeight: '900',
            letterSpacing: '-1px',
            margin: 0,
            textTransform: 'uppercase',
        },
        heroSubtitle: {
            fontSize: '16px',
            fontWeight: '600',
            opacity: 0.85,
        },
        card: {
            width: '100%',
            borderRadius: '45px',
            overflow: 'hidden',
            background: 'rgba(255, 255, 255, 0.3)',
            backdropFilter: 'blur(12px) saturate(140%)',
            border: '1px solid rgba(255, 255, 255, 0.4)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)',
            padding: isMobile ? '30px 25px' : '40px 45px',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
        },
        form: {
            width: '100%',
        },
        inputGroup: {
            marginBottom: '22px',
            position: 'relative',
        },
        roleSwitcher: {
            display: 'flex',
            justifyContent: 'center',
            gap: isMobile ? '20px' : '30px',
            marginBottom: '35px',
            width: '100%',
        },
        roleItem: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
        },
        roleCircle: (roleName, isActive) => {
            let bgColor = 'rgba(255,255,255,0.1)';
            let iconColor = 'rgba(255,255,255,0.6)';
            let accentColor = '#fff';

            if (roleName === 'user') accentColor = '#a855f7';
            if (roleName === 'kitchen') accentColor = '#f97316';
            if (roleName === 'admin') accentColor = '#3b82f6';

            return {
                width: isMobile ? '65px' : '75px',
                height: isMobile ? '65px' : '75px',
                borderRadius: '50%',
                background: isActive ? accentColor : bgColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: isMobile ? '28px' : '32px',
                color: isActive ? '#fff' : iconColor,
                transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                border: isActive ? `4px solid rgba(255,255,255,0.3)` : '2px solid rgba(255,255,255,0.1)',
                boxShadow: isActive ? `0 0 25px ${accentColor}80` : 'none',
                transform: isActive ? 'scale(1.1)' : 'scale(1)',
            };
        },
        roleLabel: (isActive) => ({
            fontSize: '13px',
            fontWeight: '800',
            color: isActive ? '#fff' : '#3e2723',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            opacity: isActive ? 1 : 0.7,
        }),
        fieldIcon: {
            position: 'absolute',
            left: '22px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '22px',
            color: '#f59e0b',
            zIndex: 2,
            opacity: 0.8,
        },
        label: {
            display: 'block',
            fontSize: '13px',
            fontWeight: '800',
            color: '#3e2723',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '10px',
            marginLeft: '4px',
            opacity: 0.9,
        },
        input: (name) => ({
            width: '100%',
            padding: '18px 24px',
            paddingLeft: '58px',
            paddingRight: name === 'password' ? '60px' : '24px',
            borderRadius: '24px',
            border: focused === name ? '2px solid #d97706' : '1px solid rgba(62, 39, 35, 0.2)',
            background: 'rgba(255, 255, 255, 0.6)',
            color: '#3e2723',
            fontSize: '16px',
            outline: 'none',
            transition: 'all 0.3s ease',
            fontWeight: '500',
            boxShadow: focused === name ? '0 0 20px rgba(217, 119, 6, 0.1)' : 'none',
            backdropFilter: 'blur(5px)',
        }),
        passwordToggle: {
            position: 'absolute',
            right: '25px',
            top: '50%',
            transform: 'translateY(-50%)',
            cursor: 'pointer',
            color: '#f59e0b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
            opacity: 0.9,
            fontSize: '22px',
        },
        loginButton: {
            width: '100%',
            padding: '22px',
            borderRadius: '24px',
            border: 'none',
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: '#fff',
            fontSize: '18px',
            fontWeight: '900',
            cursor: 'pointer',
            transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            marginTop: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            textTransform: 'uppercase',
            letterSpacing: '1.5px',
            boxShadow: '0 15px 35px rgba(217, 119, 6, 0.4)',
        },
        error: {
            padding: '16px',
            background: 'rgba(239, 68, 68, 0.2)',
            borderLeft: '5px solid #ef4444',
            borderRadius: '16px',
            color: '#fca5a5',
            fontSize: '14px',
            marginBottom: '25px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: '600',
            backdropFilter: 'blur(10px)',
        },
        footerActions: {
            textAlign: 'center',
            marginTop: '30px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '15px',
        },
        footerText: {
            fontSize: '14px',
            color: '#3e2723',
            fontWeight: '600',
            opacity: 0.8,
        },
        link: {
            color: '#d97706',
            textDecoration: 'underline',
            fontWeight: '800',
            cursor: 'pointer',
            marginLeft: '8px',
        },
        adminPortalBtn: {
            marginTop: '5px',
            padding: '12px 28px',
            borderRadius: '30px',
            border: '2px solid rgba(62, 39, 35, 0.2)',
            background: 'rgba(255,255,255,0.4)',
            backdropFilter: 'blur(10px)',
            color: '#3e2723',
            fontSize: '14px',
            fontWeight: '700',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            textTransform: 'uppercase',
            letterSpacing: '1px',
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const result = await login(username, password);
            if (result.success) {
                if (result.user.role === 'chef' || result.user.role === 'admin') {
                    navigate('/kitchen/orders');
                } else {
                    setError('Access denied. Chef role required.');
                }
            } else {
                setError(result.error || 'Invalid credentials');
            }
        } catch (err) {
            setError('An error occurred during login');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.overlay} />

            <div style={styles.container}>
                {/* Hero Section */}
                <div style={styles.heroSection}>
                    <div style={styles.heroIcon}>
                        <FaUtensils />
                    </div>
                    <div style={styles.heroText}>
                        <h1 style={styles.heroTitle}>Kitchen Console</h1>
                        <p style={styles.heroSubtitle}>Sign in to manage kitchen orders</p>
                    </div>
                </div>

                {/* Login Card */}
                <div style={styles.card}>
                    {/* Role Switcher */}
                    <div style={styles.roleSwitcher}>
                        <div style={styles.roleItem} onClick={() => navigate('/login')}>
                            <div style={styles.roleCircle('user', false)}>
                                <RiUser3Fill />
                            </div>
                            <span style={styles.roleLabel(false)}>User</span>
                        </div>
                        <div style={styles.roleItem} onClick={() => navigate('/kitchen/login')}>
                            <div style={styles.roleCircle('kitchen', true)}>
                                <FaUtensils />
                            </div>
                            <span style={styles.roleLabel(true)}>Kitchen</span>
                        </div>
                        <div style={styles.roleItem} onClick={() => navigate('/admin/login')}>
                            <div style={styles.roleCircle('admin', false)}>
                                <RiKey2Fill />
                            </div>
                            <span style={styles.roleLabel(false)}>Admin</span>
                        </div>
                    </div>

                    <form onSubmit={handleLogin} style={styles.form}>
                        {error && (
                            <div style={styles.error}>
                                <RiLockPasswordFill size={18} />
                                {error}
                            </div>
                        )}

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Chef ID / Username</label>
                            <div style={{ position: 'relative' }}>
                                <span style={styles.fieldIcon}>
                                    <RiUser3Fill />
                                </span>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    onFocus={() => setFocused('username')}
                                    onBlur={() => setFocused(null)}
                                    style={styles.input('username')}
                                    placeholder="Enter your ID"
                                    required
                                    autoComplete="username"
                                />
                            </div>
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Security PIN / Password</label>
                            <div style={{ position: 'relative' }}>
                                <span style={styles.fieldIcon}>
                                    <RiLockPasswordFill />
                                </span>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    onFocus={() => setFocused('password')}
                                    onBlur={() => setFocused(null)}
                                    style={styles.input('password')}
                                    placeholder="••••••••"
                                    required
                                    autoComplete="current-password"
                                />
                                <span
                                    style={styles.passwordToggle}
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? <RiLockUnlockFill /> : <RiLockPasswordFill />}
                                </span>
                            </div>
                        </div>

                        <button
                            type="submit"
                            style={{
                                ...styles.loginButton,
                                opacity: loading ? 0.7 : 1,
                            }}
                            disabled={loading}
                        >
                            {loading ? 'Verifying...' : (
                                <>
                                    <RiFileList3Line size={24} />
                                    Start Cooking
                                </>
                            )}
                        </button>

                        <div style={styles.footerActions}>
                            <p style={styles.footerText}>
                                Need to place an order?
                                <span style={styles.link} onClick={() => navigate('/kiosk/products')}> Back to Kiosk</span>
                            </p>

                            <button
                                type="button"
                                style={styles.adminPortalBtn}
                                onClick={() => navigate('/admin/login')}
                            >
                                Back to Admin
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-15px); }
                }
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(50px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                input::placeholder {
                    color: rgba(255, 255, 255, 0.4);
                }
            `}} />
        </div>
    );
};

export default KitchenLogin;
