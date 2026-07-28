import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, KeyRound, Mail, MapPin, Phone,
  ShieldCheck, Sparkles, UserRound,
} from 'lucide-react';
import { isSupabaseAuthConfigured, signIn as signInWithSupabase, signUpClient } from '../lib/supabaseAuth';
import { useAuth } from './AuthProvider';

export function AuthPage() {
  const navigate = useNavigate();
  const { session, profile, loading: authLoading } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password.trim() || (isSignUp && !fullName.trim())) {
      setError(isSignUp ? 'Renseignez votre nom, votre email et votre mot de passe.' : 'Entrez votre email et votre mot de passe pour continuer.');
      return;
    }
    if (!isSupabaseAuthConfigured) {
      setError('La connexion Supabase n’est pas configurée.');
      return;
    }
    setLoading(true);
    try {
      if (isSignUp) {
        const result = await signUpClient(
          email.trim(),
          password,
          fullName.trim(),
          phone,
          address,
        );
        if (!result.session) {
          setNotice('Votre compte est créé. Vérifiez votre email pour confirmer votre adresse, puis connectez-vous.');
          setIsSignUp(false);
        } else {
          navigate('/client', { replace: true });
        }
      } else {
        const result = await signInWithSupabase(email.trim(), password);
        navigate(result.role === 'admin' ? '/admin' : '/client', { replace: true });
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Impossible de se connecter.');
    } finally {
      setLoading(false);
    }
  };

  if (!authLoading && session && profile) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/client'} replace />;
  }

  return (
    <div className="auth-page">
      <div className="auth-art">
        <div className="auth-art-inner">
          <span className="auth-mark"><Sparkles size={17} /></span>
          <span className="auth-eyebrow">Nonails</span>
          <h1>Un espace pensé<br /><em>pour vous.</em></h1>
          <p>Retrouvez vos rendez-vous, vos échanges et les petits conseils de votre atelier en un seul endroit.</p>
          <div className="auth-art-note"><ShieldCheck size={16} /><span>Vos informations restent privées et protégées.</span></div>
        </div>
        <div className="auth-art-pattern" />
      </div>

      <main className="auth-card-wrap">
        <a className="auth-back" href="/"><ArrowLeft size={15} />Retour au site</a>
        <div className="auth-card">
          <div className="auth-card-heading">
            <span className="auth-eyebrow">Bienvenue dans votre espace</span>
            <h2>{isSignUp ? 'Créer mon compte' : 'Se connecter'}</h2>
            <p>
              {isSignUp
                ? 'Créez votre espace client. Le téléphone et l’adresse sont facultatifs.'
                : 'Entrez simplement vos identifiants. Votre espace s’ouvrira selon les droits de votre compte.'}
            </p>
          </div>

          <form className="auth-form" onSubmit={signIn}>
            {isSignUp && (
              <>
                <label>
                  Votre nom
                  <div className="auth-input">
                    <UserRound size={16} />
                    <input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Camille Moreau" autoComplete="name" />
                  </div>
                </label>
                <label>
                  Téléphone <small>(facultatif)</small>
                  <div className="auth-input">
                    <Phone size={16} />
                    <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+33 6 00 00 00 00" autoComplete="tel" />
                  </div>
                </label>
                <label>
                  Adresse <small>(facultatif)</small>
                  <div className="auth-input">
                    <MapPin size={16} />
                    <input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="12 rue des Fleurs, Paris" autoComplete="street-address" />
                  </div>
                </label>
              </>
            )}
            <label>
              Email
              <div className="auth-input">
                <Mail size={16} />
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@email.fr" autoComplete="email" />
              </div>
            </label>
            <label>
              Mot de passe
              <div className="auth-input">
                <KeyRound size={16} />
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Votre mot de passe" autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={8} />
              </div>
            </label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-notice" role="status">{notice}</p>}
            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? 'Connexion en cours…' : isSignUp ? 'Créer mon espace' : 'Accéder à mon espace'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="auth-help">
            {isSignUp ? (
              <><span>Vous avez déjà un compte ?</span><button type="button" onClick={() => setIsSignUp(false)}>Se connecter</button></>
            ) : (
              <><span>Première visite ?</span><button type="button" onClick={() => setIsSignUp(true)}>Créer un compte</button></>
            )}
          </div>
        </div>
        <p className="auth-footer">Nonails · Un moment pour soi</p>
      </main>
    </div>
  );
}
