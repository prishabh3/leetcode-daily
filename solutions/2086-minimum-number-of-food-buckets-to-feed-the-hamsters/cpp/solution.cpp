i += 2; // Skip i + 1 (bucket) and i + 2 (now already fed)
                }
                // Greedy choice 2: Otherwise, place bucket on the left (i - 1)
                else if (i - 1 >= 0 && hamsters[i - 1] == '.') {
                    buckets++;
                }
                // Neither side has an empty spot
                else {
                    return -1;
                }
            }
        }

        return buckets;
    }
};