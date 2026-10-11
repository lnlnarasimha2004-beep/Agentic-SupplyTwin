import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";

export default function RequireDataset() {
  const { supplyData } = useAppContext();

  if (!supplyData) {
    return <Navigate to="/setup" replace />;
  }

  return <Outlet />;
}

