import React from 'react';

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
}

const Button: React.FC<Props> = ({ children, variant = 'primary', className = '', ...props }) => {
  const baseStyles = "font-serif font-bold py-3 px-6 rounded shadow-md transform transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-cid-red text-parchment-100 border-2 border-cid-gold hover:bg-red-900",
    secondary: "bg-parchment-800 text-parchment-100 border-2 border-parchment-300 hover:bg-parchment-900",
    danger: "bg-red-600 text-white border-2 border-red-800 hover:bg-red-700"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${className}`} 
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;