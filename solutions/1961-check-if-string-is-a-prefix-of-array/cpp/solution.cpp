for (const string& word : words) {
            for (char c : word) {
                if (idx == n || s[idx] != c) {
                    return false;
                }
                ++idx;
            }
            if (idx == n) {
                return true;
            }
        }

        return false;
    }
};