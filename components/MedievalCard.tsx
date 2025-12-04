import React from 'react';

interface Props {
  children: React.ReactNode;
  className?: string;
  title?: string;
}

const MedievalCard: React.FC<Props> = ({ children, className = '', title }) => {
  return (
    <div className={`relative bg-parchment-100 border-4 border-cid-gold rounded-lg shadow-2xl p-8 max-w-2xl w-full mx-auto ${className}`}>
      {/* Corner Decorations */}
      <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-cid-red -mt-1 -ml-1"></div>
      <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-cid-red -mt-1 -mr-1"></div>
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-cid-red -mb-1 -ml-1"></div>
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-cid-red -mb-1 -mr-1"></div>

      {title && (
        <div className="text-center mb-6 border-b-2 border-parchment-300 pb-4">
          <h2 className="text-3xl font-serif font-bold text-cid-red uppercase tracking-widest drop-shadow-sm">
            {title}
          </h2>
        </div>
      )}
      
      <div className="text-parchment-900 font-sans text-lg leading-relaxed">
        {children}
      </div>
    </div>
  );
};

export default MedievalCard;