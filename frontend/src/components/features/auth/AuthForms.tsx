import React, { useState } from 'react';
import { createAuthClient } from "better-auth/react"

const authClient = createAuthClient({
    baseURL: "http://localhost:3000" // We can use env var here later
})

export function SignUpForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSignUp = async () => {
        setLoading(true);
        const params = new URLSearchParams(window.location.search);
        const redirect = params.get('redirect');
        const { data, error } = await authClient.signUp.email({
            email,
            password,
            name,
        }, {
            onSuccess: () => {
                window.location.href = redirect || "/dashboard";
            },
            onError: (ctx) => {
                alert(ctx.error.message);
                setLoading(false);
            }
        });
    };

    return (
        <div className="flex flex-col gap-4 max-w-sm mx-auto p-4 border-2 border-black shadow-[4px_4px_0px_0px_#000]">
            <h2 className="text-2xl font-bold uppercase">Join Us</h2>
            <input 
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000]"
                placeholder="Name" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
            />
            <input 
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000]"
                placeholder="Email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
            />
            <input 
                type="password"
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000]"
                placeholder="Password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
            />
            <button 
                onClick={handleSignUp} 
                disabled={loading}
                className="w-full px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-50"
            >
                {loading ? 'Processing...' : 'Sign Up'}
            </button>
        </div>
    );
}

export function SignInForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSignIn = async () => {
        setLoading(true);
        const params = new URLSearchParams(window.location.search);
        const redirect = params.get('redirect');
        const { data, error } = await authClient.signIn.email({
            email,
            password,
        }, {
            onSuccess: () => {
                window.location.href = redirect || "/dashboard";
            },
            onError: (ctx) => {
                alert(ctx.error.message);
                setLoading(false);
            }
        });
    };

    return (
        <div className="flex flex-col gap-4 max-w-sm mx-auto p-4 border-2 border-black shadow-[4px_4px_0px_0px_#000]">
            <h2 className="text-2xl font-bold uppercase">Welcome Back</h2>
            <input 
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000]"
                placeholder="Email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
            />
            <input 
                type="password"
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000]"
                placeholder="Password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
            />
            <button 
                onClick={handleSignIn} 
                disabled={loading}
                className="w-full px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-50"
            >
                {loading ? 'Processing...' : 'Sign In'}
            </button>
        </div>
    );
}
