
clc;
clear;
close all;

N = 51;

beta_values = [0 3 5 8.6];

n = 0:N-1;

figure('Name','Kaiser Beta Comparison');

hold on;

for k = 1:length(beta_values)

    beta = beta_values(k);

    w = kaiser_window(N,beta);

    plot(n,w,'LineWidth',1.5, ...
        'DisplayName',['Beta = ',num2str(beta)]);

end

title('Effect of Beta on Kaiser Window');

xlabel('Sample Index n');
ylabel('Amplitude');

legend('Location','best');

grid on;
hold off;
