// Mark the entire rectangle as visited (0)
                    for (int r = r1; r <= r2; ++r) {
                        for (int c = c1; c <= c2; ++c) {
                            land[r][c] = 0;
                        }
                    }

                    result.push_back({r1, c1, r2, c2});
                }
            }
        }

        return result;
    }
};