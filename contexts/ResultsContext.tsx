import React, { createContext, useContext, useState } from "react";

export type ResultType = {
  score: number;
  level: string;
  ai: string;
  stage: number | string;
  healing: string;
  date: string;
};

type ResultsContextType = {
  latestResult: ResultType | null;
  setLatestResult: (result: ResultType | null) => void;
};

const ResultsContext = createContext<ResultsContextType>({
  latestResult: null,
  setLatestResult: () => {},
});

export const ResultsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [latestResult, setLatestResult] = useState<ResultType | null>(null);

  return (
    <ResultsContext.Provider value={{ latestResult, setLatestResult }}>
      {children}
    </ResultsContext.Provider>
  );
};

export const useResults = () => useContext(ResultsContext);
