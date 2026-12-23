long long appealSum(string s) {
        int n = s.length();
        vector<int> last_pos(26, -1);
        long long total_appeal = 0;

        for (int i = 0; i < n; ++i) {
            int c = s[i] - 'a';
            long long left_choices = i - last_pos[c];
            long long right_choices = n - i;
            total_appeal += left_choices * right_choices;
            last_pos[c] = i;
        }

        return total_appeal;
    }
};