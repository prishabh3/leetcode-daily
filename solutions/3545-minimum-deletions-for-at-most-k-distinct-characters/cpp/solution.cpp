if (static_cast<int>(counts.size()) <= k) {
            return 0;
        }

        sort(counts.begin(), counts.end());

        int deletions = 0;
        int to_remove = static_cast<int>(counts.size()) - k;
        for (int i = 0; i < to_remove; ++i) {
            deletions += counts[i];
        }

        return deletions;
    }
};