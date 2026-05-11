import { create } from 'zustand';

interface FlightStore {
  searchedFlights: Record<string, any>;
  trackedFlights: any[];
  isSearching: boolean;
  searchError: string | null;
  currentFlight: any | null;

  setSearching: (isSearching: boolean) => void;
  setSearchError: (error: string | null) => void;
  addSearchedFlight: (flightNumber: string, data: any) => void;
  setCurrentFlight: (flight: any | null) => void;
  setTrackedFlights: (flights: any[]) => void;
  removeTrackedFlight: (id: string) => void;
  toggleFavorite: (flightNumber: string) => void;
}

export const useFlightStore = create<FlightStore>((set) => ({
  searchedFlights: {},
  trackedFlights: [],
  isSearching: false,
  searchError: null,
  currentFlight: null,

  setSearching: (isSearching) => set({ isSearching }),
  setSearchError: (error) => set({ searchError: error }),
  addSearchedFlight: (flightNumber, data) =>
    set((state) => ({
      searchedFlights: {
        ...state.searchedFlights,
        [flightNumber]: { ...data, searchedAt: Date.now() },
      },
      isSearching: false,
      searchError: null,
    })),
  setCurrentFlight: (flight) => set({ currentFlight: flight }),
  setTrackedFlights: (flights) => set({ trackedFlights: flights }),
  removeTrackedFlight: (id) =>
    set((state) => ({
      trackedFlights: state.trackedFlights.filter((f) => f.id !== id),
    })),
  toggleFavorite: (flightNumber) =>
    set((state) => {
      const searchedFlights = { ...state.searchedFlights };
      if (searchedFlights[flightNumber]) {
        searchedFlights[flightNumber] = {
          ...searchedFlights[flightNumber],
          isFavorite: !searchedFlights[flightNumber].isFavorite,
        };
      }
      return { searchedFlights };
    }),
}));
