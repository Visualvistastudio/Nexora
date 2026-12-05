import React from "react";

export default function AdminLoading() {
  return (
    <div className="min-h-[60vh] bg-[#F7F5EF] flex items-center justify-center p-6">
      <div className="text-center space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-[#000000] border-t-[#D5F36A] animate-spin mx-auto" />
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#000000]">
          Loading Nexora Studio CMS...
        </p>
      </div>
    </div>
  );
}
