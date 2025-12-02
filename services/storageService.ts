import { Bike } from "../types";

const STORAGE_KEY = 'bike_flip_inventory';

export const getBikes = (): Bike[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveBike = (bike: Bike): void => {
  const bikes = getBikes();
  const index = bikes.findIndex(b => b.id === bike.id);
  if (index >= 0) {
    bikes[index] = bike;
  } else {
    bikes.unshift(bike); // Add to top
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bikes));
};

export const deleteBike = (id: string): void => {
  const bikes = getBikes().filter(b => b.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bikes));
};

export const getBikeById = (id: string): Bike | undefined => {
  const bikes = getBikes();
  return bikes.find(b => b.id === id);
};
