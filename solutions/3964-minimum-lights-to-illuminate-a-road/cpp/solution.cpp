int active = 0;
        int added = 0;
        for (int i = 0; i < n; ++i) {
            active += diff[i];
            if (active == 0) {
                added++;
                // Consume diff updates for the skipped indices i + 1 and i + 2
                if (i + 1 < n) active += diff[i + 1];
                if (i + 2 < n) active += diff[i + 2];
                i += 2; // Loop's ++i advances to i + 3
            }
        }

        return added;
    }
};