path.push_back(u);
                st.pop_back();
            }
        }

        reverse(path.begin(), path.end());

        vector<vector<int>> result;
        result.reserve(pairs.size());
        for (size_t i = 0; i + 1 < path.size(); ++i) {
            result.push_back({path[i], path[i + 1]});
        }

        return result;
    }
};