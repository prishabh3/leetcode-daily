for (char c : s) {
            if (isdigit(c)) {
                int d = c - '0';
                if (d > largest) {
                    secondLargest = largest;
                    largest = d;
                } else if (d < largest && d > secondLargest) {
                    secondLargest = d;
                }
            }
        }

        return secondLargest;
    }
};